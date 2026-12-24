import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { assessPage, assessQuality, cleanPage, guessLanguage } from "@/lib/book/clean";
import { choosePdf } from "@/lib/archive/item";
import { detectLanguage } from "@/lib/text/language";

vi.mock("server-only", () => ({}));

// Text pdf.js pulled from a real Urdu book made with a legacy (non-Unicode) Nastaliq font.
const inpage = cleanPage(readFileSync(new URL("./fixtures/inpage-urdu.txt", import.meta.url), "utf8"));
const urdu = "رسول اللہ صلی اللہ علیہ وسلم کی زندگی ہر مسلمان کے لیے بہترین نمونہ ہے۔ آپ نے صبر، شکر اور عدل کے ساتھ زندگی گزاری۔";
const english =
  "Patience is half of faith. In every hardship there is ease, and the one who waits with trust finds that the night always gives way to morning, as the traveller found water at the foot of the hill.";
const romanUrdu =
  "Sabr aadha imaan hai. Har mushkil ke saath aasani hai, aur jo bharose ke saath intezaar karta hai woh dekhta hai ke raat hamesha subah mein badal jaati hai aur safar aasaan ho jaata hai.";

describe("legacy Urdu font text", () => {
  it("is garbled, whatever language is expected", () => {
    expect(assessPage(inpage)).toBe("garbled");
    expect(assessPage(inpage, "ur")).toBe("garbled");
    expect(assessQuality([inpage, inpage, english])).toBe("garbled");
  });

  it("makes the app assume Urdu rather than English", () => {
    expect(detectLanguage(inpage)).toBe("en");
    expect(guessLanguage([inpage], detectLanguage(inpage))).toBe("ur");
  });

  it("does not stop a book with one odd page out of many", () => {
    expect(assessQuality([inpage, english, english, english, english])).toBe("good");
  });
});

describe("expected language", () => {
  it("flags English letters when the book should be Urdu", () => {
    expect(assessPage(english, "ur")).toBe("garbled");
  });
  it("accepts real Urdu", () => {
    expect(assessPage(urdu.repeat(2), "ur")).toBe("good");
    expect(assessPage(urdu.repeat(2))).toBe("good");
  });
  it("accepts plain English and Roman Urdu", () => {
    expect(assessPage(english, "en")).toBe("good");
    expect(assessPage(romanUrdu)).toBe("good");
  });
});

describe("choosePdf", () => {
  it("prefers the text PDF, skips borrow-only files", () => {
    const pick = choosePdf([
      { name: "scan.pdf", format: "Image Container PDF", size: "9" },
      { name: "book_text.pdf", format: "Text PDF", size: "5" },
      { name: "locked.pdf", format: "Text PDF", size: "99", private: "true" },
    ]);
    expect(pick?.name).toBe("book_text.pdf");
  });
});

describe("googleVisionOcr", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends the page with an Urdu hint and returns the text", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ responses: [{ fullTextAnnotation: { text: "صبر آدھا ایمان ہے" } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { googleVisionOcr } = await import("@/lib/ocr/google-vision");
    expect(await googleVisionOcr("aGk=", "ur", "key")).toBe("صبر آدھا ایمان ہے");
    const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.requests[0].imageContext.languageHints).toEqual(["ur"]);
    expect(sent.requests[0].features[0].type).toBe("DOCUMENT_TEXT_DETECTION");
  });

  it("explains a disabled API", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
    const { googleVisionOcr } = await import("@/lib/ocr/google-vision");
    await expect(googleVisionOcr("aGk=", "ur", "key")).rejects.toThrow(/Cloud Vision API is enabled/);
  });
});

describe("geminiOcr", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends the page with a transcription prompt and returns only the text", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        candidates: [{ content: { parts: [{ text: "thinking…", thought: true }, { text: "صبر آدھا ایمان ہے\n" }] } }],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { geminiOcr } = await import("@/lib/ocr/gemini");
    expect(await geminiOcr("aGk=", "ur", "key", "gemini-test")).toBe("صبر آدھا ایمان ہے");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/models/gemini-test:generateContent");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("key");
    const sent = JSON.parse(init.body as string);
    expect(sent.contents[0].parts[0].text).toMatch(/Do not translate/);
    expect(sent.contents[0].parts[1].inline_data.mime_type).toBe("image/jpeg");
  });

  it("marks the free-tier limit so the browser waits and retries", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429 })));
    const { geminiOcr } = await import("@/lib/ocr/gemini");
    await expect(geminiOcr("aGk=", "ur", "key")).rejects.toMatchObject({ status: 429 });
  });

  it("explains an unknown model", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    const { geminiOcr } = await import("@/lib/ocr/gemini");
    await expect(geminiOcr("aGk=", "ur", "key", "gemini-old")).rejects.toThrow(/GEMINI_MODEL/);
  });
});

describe("ocrEngine", () => {
  it("prefers Gemini, then Cloud Vision, else the browser", async () => {
    const { ocrEngine } = await import("@/lib/ocr/engine");
    expect(ocrEngine({ GEMINI_API_KEY: "g", GOOGLE_VISION_API_KEY: "v" })).toBe("gemini");
    expect(ocrEngine({ GOOGLE_VISION_API_KEY: "v" })).toBe("google-vision");
    expect(ocrEngine({})).toBe("browser");
  });
});
