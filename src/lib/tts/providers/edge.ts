import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { MICROSOFT_NARRATORS } from "../narrators";
import { escapeXml, paceToRate } from "../ssml";
import { TtsError, type Language, type SynthesizeRequest, type TtsProvider } from "../types";

/**
 * Microsoft Edge "Read Aloud" voices: free and keyless, but unofficial.
 * Microsoft can change or block this service at any time; use Azure for anything
 * that must keep working.
 */
export const edgeProvider: TtsProvider = {
  id: "edge",
  label: "Microsoft Edge voices (free)",
  maxChunkChars: (language: Language) => (language === "ur" ? 1200 : 2500),
  narrators: () => MICROSOFT_NARRATORS,

  async synthesize({ text, narrator, pace, signal }: SynthesizeRequest) {
    const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 60000 });
    try {
      await tts.setMetadata(narrator.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(escapeXml(text), { rate: paceToRate(pace) });
      return await new Promise<Uint8Array>((resolve, reject) => {
        const parts: Buffer[] = [];
        const onAbort = () => reject(new TtsError("Cancelled", false, 499));
        signal?.addEventListener("abort", onAbort, { once: true });
        audioStream.on("data", (d: Buffer) => parts.push(d));
        audioStream.on("error", (e: Error) => reject(new TtsError(`Edge voice service failed: ${e.message}`, true)));
        audioStream.on("close", () => {
          signal?.removeEventListener("abort", onAbort);
          const audio = Buffer.concat(parts);
          if (audio.length === 0) reject(new TtsError("Edge voice service returned no audio", true));
          else resolve(new Uint8Array(audio));
        });
      });
    } catch (e) {
      if (e instanceof TtsError) throw e;
      throw new TtsError(`Could not reach the Edge voice service: ${(e as Error).message}`, true);
    } finally {
      tts.close();
    }
  },
};
