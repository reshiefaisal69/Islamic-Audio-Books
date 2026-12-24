import { describe, expect, it } from "vitest";
import { chunkText, normalizeText } from "@/lib/text/chunk";

describe("chunkText", () => {
  it("keeps short text in one chunk", () => {
    expect(chunkText("Patience is half of faith.", 200)).toEqual(["Patience is half of faith."]);
  });

  it("never exceeds the limit and loses no words", () => {
    const text = Array.from({ length: 80 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const chunks = chunkText(text, 120);
    expect(chunks.every((c) => c.length <= 120)).toBe(true);
    expect(chunks.join(" ").split(/\s+/)).toEqual(normalizeText(text).split(/\s+/));
  });

  it("breaks Urdu at the Urdu full stop", () => {
    const urdu = "صبر آدھا ایمان ہے۔ ہر مشکل کے ساتھ آسانی ہے۔ رات صبح میں بدل جاتی ہے۔";
    const chunks = chunkText(urdu, 60);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.endsWith("۔"))).toBe(true);
  });

  it("splits a very long sentence at commas, then spaces", () => {
    const long = Array.from({ length: 40 }, () => "word word word,").join(" ");
    const chunks = chunkText(long, 70);
    expect(chunks.every((c) => c.length <= 70)).toBe(true);
  });

  it("cuts an unbroken run of letters", () => {
    expect(chunkText("a".repeat(250), 100).map((c) => c.length)).toEqual([100, 100, 50]);
  });

  it("folds Arabic presentation forms from PDFs into plain letters", () => {
    // ﺻﺒﺮ written with presentation-form code points
    expect(normalizeText("\uFEBB\uFE92\uFEAE")).toBe("صبر");
  });
});
