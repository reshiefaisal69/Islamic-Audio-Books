// Splits a book's text into pieces small enough for one voice request,
// breaking at sentence ends where it can so the narration never cuts a word.

const SENTENCE_END = /(?<=[.!?\u06D4\u061F…])\s+/u; // . ! ? ۔ ؟
const CLAUSE_BREAK = /(?<=[,;:\u060C\u061B])\s+/u; // , ; : ، ؛

export function normalizeText(text: string): string {
  return text
    .normalize("NFKC") // folds Arabic presentation forms from PDFs back into plain letters
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B\uFEFF]/g, "")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Breaks one sentence that is too long at commas, then at spaces, then anywhere. */
function fit(piece: string, max: number): string[] {
  if (piece.length <= max) return [piece];
  for (const pattern of [CLAUSE_BREAK, /\s+/u]) {
    const parts = piece.split(pattern).filter(Boolean);
    if (parts.length > 1) return pack(parts.flatMap((p) => fit(p, max)), max);
  }
  const out: string[] = [];
  for (let i = 0; i < piece.length; i += max) out.push(piece.slice(i, i + max));
  return out;
}

/** Greedily joins pieces with spaces while they stay within max. */
function pack(pieces: string[], max: number): string[] {
  const out: string[] = [];
  let current = "";
  for (const piece of pieces) {
    if (current && current.length + 1 + piece.length > max) {
      out.push(current);
      current = piece;
    } else {
      current = current ? `${current} ${piece}` : piece;
    }
  }
  if (current) out.push(current);
  return out;
}

export function chunkText(text: string, maxChars: number): string[] {
  if (maxChars < 50) throw new Error("maxChars is too small");
  const sentences = normalizeText(text)
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, " ").trim())
    .filter(Boolean)
    .flatMap((para) => para.split(SENTENCE_END))
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => fit(s, maxChars));
  return pack(sentences, maxChars);
}
