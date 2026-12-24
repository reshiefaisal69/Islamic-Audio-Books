import { MICROSOFT_NARRATORS } from "../narrators";
import type { Language, SynthesizeRequest, TtsProvider } from "../types";

// One silent MPEG-2 Layer III frame: 24 kHz mono, 48 kbit/s, 576 samples (24 ms).
const SILENT_FRAME = Buffer.from(
  "//NkxHwAAANIAAAAAFVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV",
  "base64",
);

/** Offline stand-in for development and tests: returns silence as long as the text would take to read. */
export const mockProvider: TtsProvider = {
  id: "mock",
  label: "Silent test voice",
  maxChunkChars: (_language: Language) => 1500,
  narrators: () => MICROSOFT_NARRATORS,
  async synthesize({ text, pace }: SynthesizeRequest) {
    const seconds = Math.max(0.5, text.length / 15 / pace);
    const frames = Math.ceil(seconds / 0.024);
    return new Uint8Array(Buffer.concat(Array.from({ length: frames }, () => SILENT_FRAME)));
  },
};
