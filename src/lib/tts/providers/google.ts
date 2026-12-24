import { GOOGLE_NARRATORS } from "../narrators";
import { TtsError, type Language, type SynthesizeRequest, type TtsProvider } from "../types";

const ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize";

/** Google Cloud Text-to-Speech. Its limit is 5,000 bytes per request, and Urdu letters take 2 bytes each. */
export function createGoogleProvider(apiKey: string): TtsProvider {
  return {
    id: "google",
    label: "Google Cloud Text-to-Speech",
    maxChunkChars: (language: Language) => (language === "ur" ? 1800 : 4500),
    narrators: () => GOOGLE_NARRATORS,

    async synthesize({ text, narrator, pace, signal }: SynthesizeRequest) {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: narrator.locale, name: narrator.voice },
          audioConfig: { audioEncoding: "MP3", sampleRateHertz: 24000, speakingRate: pace },
        }),
      });
      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500;
        throw new TtsError(`Google Text-to-Speech returned ${res.status}.`, retryable);
      }
      const body = (await res.json()) as { audioContent?: string };
      if (!body.audioContent) throw new TtsError("Google Text-to-Speech returned no audio", true);
      return new Uint8Array(Buffer.from(body.audioContent, "base64"));
    },
  };
}
