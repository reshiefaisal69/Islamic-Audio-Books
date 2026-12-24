import { MICROSOFT_NARRATORS } from "../narrators";
import { buildSsml } from "../ssml";
import { TtsError, type Language, type SynthesizeRequest, type TtsProvider } from "../types";

/** Azure AI Speech, the official service behind the same Microsoft voices. */
export function createAzureProvider(key: string, region: string): TtsProvider {
  const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  return {
    id: "azure",
    label: "Azure AI Speech",
    maxChunkChars: (language: Language) => (language === "ur" ? 2000 : 4000),
    narrators: () => MICROSOFT_NARRATORS,

    async synthesize({ text, narrator, pace, signal }: SynthesizeRequest) {
      const res = await fetch(endpoint, {
        method: "POST",
        signal,
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
          "User-Agent": "islamic-audio-books",
        },
        body: buildSsml(text, narrator.voice, narrator.locale, pace),
      });
      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500;
        const hint = res.status === 401 ? " Check AZURE_SPEECH_KEY and AZURE_SPEECH_REGION." : "";
        throw new TtsError(`Azure Speech returned ${res.status}.${hint}`, retryable);
      }
      return new Uint8Array(await res.arrayBuffer());
    },
  };
}
