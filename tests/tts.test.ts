import { describe, expect, it } from "vitest";
import { audioFileName, joinMp3, stripId3 } from "@/lib/audio/mp3";
import { resolveProvider } from "@/lib/tts/registry";
import { buildSsml, paceToRate } from "@/lib/tts/ssml";
import { mockProvider } from "@/lib/tts/providers/mock";

describe("resolveProvider", () => {
  it("uses the free Edge voices with no keys", () => expect(resolveProvider({}).id).toBe("edge"));
  it("prefers Azure when its key is set", () => expect(resolveProvider({ AZURE_SPEECH_KEY: "k" }).id).toBe("azure"));
  it("uses Google when only its key is set", () => expect(resolveProvider({ GOOGLE_TTS_API_KEY: "k" }).id).toBe("google"));
  it("honours TTS_PROVIDER", () => expect(resolveProvider({ TTS_PROVIDER: "mock", AZURE_SPEECH_KEY: "k" }).id).toBe("mock"));
  it("explains a missing key", () => expect(() => resolveProvider({ TTS_PROVIDER: "azure" })).toThrow(/AZURE_SPEECH_KEY/));
  it("rejects unknown services", () => expect(() => resolveProvider({ TTS_PROVIDER: "x" })).toThrow(/Unknown/));

  it("offers male narrators in both languages", () => {
    for (const env of [{}, { GOOGLE_TTS_API_KEY: "k" }]) {
      const narrators = resolveProvider(env).narrators();
      expect(narrators.some((n) => n.language === "ur")).toBe(true);
      expect(narrators.some((n) => n.language === "en")).toBe(true);
      expect(narrators.every((n) => n.gender === "male")).toBe(true);
    }
  });
});

describe("ssml", () => {
  it("escapes the book's text", () => {
    expect(buildSsml('Tom & "Jerry" <b>', "v", "en-US", 1)).toContain("Tom &amp; &quot;Jerry&quot; &lt;b&gt;");
  });
  it("maps pace to a prosody rate", () => {
    expect(paceToRate(0.9)).toBe("-10%");
    expect(paceToRate(1)).toBe("+0%");
    expect(paceToRate(1.1)).toBe("+10%");
  });
});

describe("mp3", () => {
  it("strips an ID3v2 tag", () => {
    const tag = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 2, 0xaa, 0xbb, 0xff, 0xf3]);
    expect(Array.from(stripId3(tag))).toEqual([0xff, 0xf3]);
  });
  it("joins pieces end to end", async () => {
    const a = await mockProvider.synthesize({ text: "a".repeat(30), narrator: mockProvider.narrators()[0], pace: 1 });
    const joined = joinMp3([a, a]);
    expect(joined.length).toBe(a.length * 2);
    expect(joined[0]).toBe(0xff);
  });
  it("makes safe file names", () => {
    expect(audioFileName('Seerat: "Part 1/2"')).toBe("Seerat Part 1 2.mp3");
    expect(audioFileName("صبر کی کتاب")).toBe("صبر کی کتاب.mp3");
    expect(audioFileName("  ")).toBe("audiobook.mp3");
  });
});
