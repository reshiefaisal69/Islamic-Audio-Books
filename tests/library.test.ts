import { describe, expect, it, vi } from "vitest";
import { ID_PATTERN, isOwnBlobUrl, newId, parseSaveRequest, sortLibrary } from "@/lib/library/validate";
import type { SavedAudiobook } from "@/lib/library/types";

vi.mock("server-only", () => ({}));

const valid = { title: "  Seerat   un Nabi ", language: "ur", narrator: "Asad", durationSeconds: 3600.4, sizeBytes: 21_000_000 };

describe("parseSaveRequest", () => {
  it("tidies and accepts good details", () => {
    expect(parseSaveRequest(valid)).toEqual({
      title: "Seerat un Nabi",
      language: "ur",
      narrator: "Asad",
      durationSeconds: 3600,
      sizeBytes: 21_000_000,
      sourceUrl: undefined,
    });
  });

  it.each([
    [{ ...valid, title: " " }, /title/],
    [{ ...valid, language: "ar" }, /English or Urdu/],
    [{ ...valid, narrator: "" }, /narrator/],
    [{ ...valid, durationSeconds: 0 }, /length/],
    [{ ...valid, sizeBytes: 600 * 1024 * 1024 }, /500 MB/],
    [null, /title/],
  ])("rejects %j", (body, message) => expect(() => parseSaveRequest(body)).toThrow(message));

  it("keeps only archive.org source links", () => {
    expect(parseSaveRequest({ ...valid, sourceUrl: "https://archive.org/details/x" }).sourceUrl).toBe(
      "https://archive.org/details/x",
    );
    expect(parseSaveRequest({ ...valid, sourceUrl: "https://evil.example/x" }).sourceUrl).toBeUndefined();
  });
});

describe("isOwnBlobUrl", () => {
  it("accepts this app's uploaded audio", () => {
    expect(isOwnBlobUrl("https://abc123.public.blob.vercel-storage.com/library/audio/book-XyZ.mp3")).toBe(true);
  });
  it.each([
    "https://abc.public.blob.vercel-storage.com/library/meta/x.json",
    "https://evil.example/library/audio/x.mp3",
    "http://abc.public.blob.vercel-storage.com/library/audio/x.mp3",
    "not a url",
  ])("rejects %s", (url) => expect(isOwnBlobUrl(url)).toBe(false));
});

describe("ids and order", () => {
  it("makes sortable ids", () => {
    expect(newId(new Date("2026-12-24T14:30:00Z"))).toMatch(/^20261224143000-[0-9a-f]{8}$/);
    expect(ID_PATTERN.test(newId())).toBe(true);
  });
  it("lists newest first", () => {
    const a = { createdAt: "2026-12-01T00:00:00Z" } as SavedAudiobook;
    const b = { createdAt: "2026-12-24T00:00:00Z" } as SavedAudiobook;
    expect(sortLibrary([a, b])).toEqual([b, a]);
  });
});

describe("libraryStatus", () => {
  it("picks where audiobooks are kept", async () => {
    const { libraryStatus } = await import("@/lib/library/store");
    expect(libraryStatus({ BLOB_READ_WRITE_TOKEN: "t", NODE_ENV: "production" })).toEqual({ mode: "blob", saving: true });
    expect(libraryStatus({ NODE_ENV: "development" })).toEqual({ mode: "local", saving: true });
    expect(libraryStatus({ NODE_ENV: "production" })).toEqual({ mode: "off", saving: false });
    expect(libraryStatus({ BLOB_READ_WRITE_TOKEN: "t", LIBRARY_SAVING: "closed" })).toEqual({ mode: "blob", saving: false });
    expect(libraryStatus({ BLOB_READ_WRITE_TOKEN: "t", LIBRARY_ENABLED: "false" })).toEqual({ mode: "off", saving: false });
  });
});
