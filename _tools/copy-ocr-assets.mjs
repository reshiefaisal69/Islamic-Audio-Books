// Copies the OCR engine and its English and Urdu language data into public/ocr,
// so scanned pages are read without loading code from a CDN.
// Runs on postinstall, predev and prebuild. Output is git-ignored.
import { cpSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nm = join(root, "node_modules");
const out = join(root, "public", "ocr");

if (!existsSync(join(nm, "tesseract.js"))) {
  console.warn("copy-ocr-assets: tesseract.js is not installed yet, skipping");
  process.exit(0);
}

mkdirSync(join(out, "core"), { recursive: true });
mkdirSync(join(out, "lang"), { recursive: true });

cpSync(join(nm, "tesseract.js", "dist", "worker.min.js"), join(out, "worker.min.js"));

const coreDir = join(nm, "tesseract.js-core");
for (const f of readdirSync(coreDir)) {
  if (/^tesseract-core.*lstm.*\.(js|wasm)$/.test(f)) cpSync(join(coreDir, f), join(out, "core", f));
}

for (const lang of ["eng", "urd"]) {
  cpSync(
    join(nm, "@tesseract.js-data", lang, "4.0.0_best_int", `${lang}.traineddata.gz`),
    join(out, "lang", `${lang}.traineddata.gz`),
  );
}
console.log("copy-ocr-assets: OCR files ready in public/ocr");
