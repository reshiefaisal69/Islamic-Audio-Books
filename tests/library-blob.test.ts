import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedAudiobook } from "@/lib/library/types";

vi.mock("server-only", () => ({}));

const blob = vi.hoisted(() => {
  class BlobNotFoundError extends Error {}
  class BlobPreconditionFailedError extends Error {}
  const state = { index: null as SavedAudiobook[] | null, etag: "e0", conflicts: 0 };
  return {
    state,
    BlobNotFoundError,
    BlobPreconditionFailedError,
    head: vi.fn(async () => {
      if (!state.index) throw new BlobNotFoundError("missing");
      return { url: "https://x.public.blob.vercel-storage.com/library/index.json", etag: state.etag };
    }),
    put: vi.fn(async (_path: string, body: string, opts: { ifMatch?: string }) => {
      if (state.conflicts > 0) {
        state.conflicts--;
        throw new BlobPreconditionFailedError("changed");
      }
      if (state.index && opts.ifMatch !== state.etag) throw new BlobPreconditionFailedError("changed");
      state.index = JSON.parse(body);
      state.etag = `e${Number(state.etag.slice(1)) + 1}`;
      return {};
    }),
  };
});
vi.mock("@vercel/blob", () => blob);

const item = (id: string, createdAt: string): SavedAudiobook => ({
  id,
  title: id,
  language: "en",
  narrator: "Andrew",
  durationSeconds: 60,
  sizeBytes: 1000,
  audioUrl: `https://x.public.blob.vercel-storage.com/library/audio/${id}.mp3`,
  createdAt,
});

describe("Vercel Blob library", () => {
  beforeEach(() => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(blob.state.index)));
    blob.state.index = null;
    blob.state.etag = "e0";
    blob.state.conflicts = 0;
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("is empty before anything is saved", async () => {
    const { listLibrary } = await import("@/lib/library/store");
    expect(await listLibrary()).toEqual([]);
  });

  it("adds each save to the index and lists newest first", async () => {
    const { listLibrary, saveMeta } = await import("@/lib/library/store");
    await saveMeta(item("a", "2026-12-01T00:00:00Z"));
    await saveMeta(item("b", "2026-12-24T00:00:00Z"));
    expect((await listLibrary()).map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("retries when another save changed the index first", async () => {
    const { saveMeta } = await import("@/lib/library/store");
    await saveMeta(item("a", "2026-12-01T00:00:00Z"));
    blob.state.conflicts = 2;
    await saveMeta(item("b", "2026-12-02T00:00:00Z"));
    expect(blob.state.index?.map((i) => i.id)).toEqual(["a", "b"]);
  });
});
