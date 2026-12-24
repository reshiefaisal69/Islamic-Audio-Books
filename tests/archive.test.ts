import { describe, expect, it } from "vitest";
import {
  chooseTextSource,
  isLendingOnly,
  languageFromMetadata,
  parseArchiveIdentifier,
} from "@/lib/archive/item";

describe("parseArchiveIdentifier", () => {
  it.each([
    ["https://archive.org/details/SeeratUnNabi", "SeeratUnNabi"],
    ["https://archive.org/details/SeeratUnNabi/page/n5/mode/2up", "SeeratUnNabi"],
    ["http://www.archive.org/download/riyad-us-saliheen/file.pdf", "riyad-us-saliheen"],
    ["https://archive.org/embed/book_2020.01", "book_2020.01"],
    ["SeeratUnNabi", "SeeratUnNabi"],
  ])("%s", (input, id) => expect(parseArchiveIdentifier(input)).toBe(id));

  it.each([
    "https://example.com/details/x",
    "https://archive.org.evil.com/details/x",
    "https://archive.org/search?query=urdu",
    "file:///etc/passwd",
    "../secret",
    "",
  ])("rejects %s", (input) => expect(parseArchiveIdentifier(input)).toBeNull());
});

describe("chooseTextSource", () => {
  it("prefers archive.org's own OCR text", () => {
    const pick = chooseTextSource([
      { name: "book.pdf", format: "Text PDF", size: "9000000" },
      { name: "book_djvu.txt", format: "DjVuTXT", size: "800000" },
    ]);
    expect(pick).toEqual({ kind: "text", file: expect.objectContaining({ name: "book_djvu.txt" }) });
  });

  it("falls back to a PDF", () => {
    expect(chooseTextSource([{ name: "scan.pdf", format: "Image Container PDF" }])?.kind).toBe("pdf");
  });

  it("skips files that are only for borrowing", () => {
    const files = [{ name: "book.pdf", format: "Text PDF", private: "true" }];
    expect(chooseTextSource(files)).toBeNull();
    expect(isLendingOnly(files)).toBe(true);
  });
});

describe("languageFromMetadata", () => {
  it("reads codes and names", () => {
    expect(languageFromMetadata("urd")).toBe("ur");
    expect(languageFromMetadata(["English"])).toBe("en");
    expect(languageFromMetadata("ara")).toBeUndefined();
  });
});
