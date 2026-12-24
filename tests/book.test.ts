import { describe, expect, it } from "vitest";
import { assessQuality, cleanPage } from "@/lib/book/clean";
import { detectLanguage, estimateMinutes } from "@/lib/text/language";

describe("cleanPage", () => {
  it("drops bare page numbers, Urdu digits too", () => {
    expect(cleanPage("Chapter one\n12\nThe traveller\n۱۲")).toBe("Chapter one\nThe traveller");
  });
  it("rejoins words hyphenated across lines", () => {
    expect(cleanPage("the travel-\nler walked")).toBe("the traveller walked");
  });
});

describe("assessQuality", () => {
  const prose = "Patience is half of faith and in every hardship there is ease for those who wait.";
  it("accepts real text", () => expect(assessQuality([prose, prose])).toBe("good"));
  it("flags pages with no text as scanned", () => expect(assessQuality(["", " ", prose])).toBe("scanned"));
  it("flags legacy-font Urdu as garbled", () => {
    const inpage = "ÛÛ’ ¾Ø§Ù„Ù… ÚˆÛŒ Ø±Ø§ Ø¨ Ú©Û’ Ø³Ø§ØªÚ¾ ÛÛ’ Ú©ÛŒ Ú©ØªØ§Ø¨ Ù…ÛŒÚº".repeat(3);
    expect(assessQuality([inpage])).toBe("garbled");
  });
});

describe("detectLanguage", () => {
  it("spots Urdu", () => expect(detectLanguage("صبر آدھا ایمان ہے، ہر مشکل کے ساتھ آسانی ہے۔ (Sabr)")).toBe("ur"));
  it("defaults to English", () => expect(detectLanguage("The Book of Patience")).toBe("en"));
});

describe("estimateMinutes", () => {
  it("is at least one minute", () => expect(estimateMinutes(10)).toBe(1));
  it("scales with length", () => expect(estimateMinutes(14 * 60 * 30)).toBe(30));
});
