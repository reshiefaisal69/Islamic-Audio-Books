// Joins MP3 pieces from one voice into a single file. Every provider here returns
// constant-bitrate 24 kHz mono MP3, so frames can be placed end to end once any
// ID3 tag at the start of a piece is removed.

function id3Length(bytes: Uint8Array): number {
  if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return 0;
  const size = ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14) | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f);
  const footer = bytes[5] & 0x10 ? 10 : 0;
  return 10 + size + footer;
}

export function stripId3(bytes: Uint8Array): Uint8Array {
  const n = id3Length(bytes);
  return n > 0 ? bytes.subarray(Math.min(n, bytes.length)) : bytes;
}

export function joinMp3(parts: Uint8Array[]): Uint8Array {
  const stripped = parts.map(stripId3);
  const total = stripped.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of stripped) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

/** A file name safe on every system, from the book's title. */
export function audioFileName(title: string): string {
  const base = title
    .normalize("NFKC")
    .replace(/[\\/:*?"<>|\u0000-\u001F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return `${base || "audiobook"}.mp3`;
}
