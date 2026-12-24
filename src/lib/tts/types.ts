// Shared contract for every voice service. See map/objects/narration/tts-provider.md.

export type Language = "en" | "ur";

export const LANGUAGES: { code: Language; label: string; nativeLabel: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", label: "English", nativeLabel: "English", dir: "ltr" },
  { code: "ur", label: "Urdu", nativeLabel: "اردو", dir: "rtl" },
];

export type ProviderId = "edge" | "azure" | "google" | "mock";

export interface Narrator {
  /** Stable id sent back by the client; unique within one provider. */
  id: string;
  /** What the listener sees in the dropdown. */
  name: string;
  language: Language;
  gender: "male" | "female";
  /** Short accent or style note, e.g. "Pakistani Urdu". */
  accent: string;
  /** The voice name the provider's API expects. */
  voice: string;
  /** BCP-47 locale of the voice, e.g. "ur-PK". */
  locale: string;
}

/** Speaking pace. 1 is the voice's normal speed. */
export type Pace = 0.9 | 1 | 1.1;

export interface SynthesizeRequest {
  text: string;
  narrator: Narrator;
  pace: Pace;
  signal?: AbortSignal;
}

export interface TtsProvider {
  id: ProviderId;
  /** Name shown in the app's footer. */
  label: string;
  /** Largest chunk of text, in characters, this provider handles well in one request. */
  maxChunkChars(language: Language): number;
  narrators(): Narrator[];
  /** Returns MP3 bytes (24 kHz mono) for the text. */
  synthesize(req: SynthesizeRequest): Promise<Uint8Array>;
}

export class TtsError extends Error {
  constructor(
    message: string,
    /** true when trying the same chunk again might work (rate limit, timeout). */
    public readonly retryable: boolean,
    public readonly status = 502,
  ) {
    super(message);
    this.name = "TtsError";
  }
}
