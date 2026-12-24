// Browser-side driver: sends each chunk of the book to /api/synthesize,
// a few at a time, retrying the ones that fail for passing reasons.
import type { Pace } from "../tts/types";

export interface SynthesisProgress {
  done: number;
  total: number;
}

export class SynthesisFailed extends Error {}

const CONCURRENCY = 3;
const MAX_ATTEMPTS = 4;

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), reject(new DOMException("Cancelled", "AbortError"))), {
      once: true,
    });
  });

export async function synthesizeChunk(
  text: string,
  narratorId: string,
  pace: Pace,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("/api/synthesize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, narratorId, pace }),
      signal,
    });
    if (res.ok) return new Uint8Array(await res.arrayBuffer());
    const body = (await res.json().catch(() => ({}))) as { error?: string; retryable?: boolean };
    const retryable = body.retryable ?? res.status >= 500;
    if (!retryable || attempt >= MAX_ATTEMPTS) {
      throw new SynthesisFailed(body.error ?? `The voice service returned ${res.status}.`);
    }
    await wait(800 * 2 ** (attempt - 1), signal);
  }
}

export async function synthesizeBook(
  chunks: string[],
  narratorId: string,
  pace: Pace,
  onProgress: (p: SynthesisProgress) => void,
  signal?: AbortSignal,
): Promise<Uint8Array[]> {
  const results: Uint8Array[] = new Array(chunks.length);
  let next = 0;
  let done = 0;
  onProgress({ done, total: chunks.length });

  async function worker() {
    while (next < chunks.length) {
      const i = next++;
      results[i] = await synthesizeChunk(chunks[i], narratorId, pace, signal);
      done++;
      onProgress({ done, total: chunks.length });
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, worker));
  return results;
}
