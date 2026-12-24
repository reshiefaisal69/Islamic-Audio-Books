"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { assessQuality, cleanPage, countChars, guessLanguage } from "@/lib/book/clean";
import type { Book } from "@/lib/book/types";
import { audioFileName, joinMp3 } from "@/lib/audio/mp3";
import { synthesizeBook, synthesizeChunk } from "@/lib/audio/synthesize-book";
import { chunkText } from "@/lib/text/chunk";
import { detectLanguage, estimateMinutes } from "@/lib/text/language";
import type { LibraryStatus } from "@/lib/library/types";
import type { OcrEngine } from "@/lib/ocr/engine";
import type { Language, Pace } from "@/lib/tts/types";
import { BookStep } from "./BookStep";
import { ListenStep, type Job } from "./ListenStep";
import { Masthead } from "./Masthead";
import { NarrationStep, type NarratorOption } from "./NarrationStep";
import styles from "./studio.module.css";

interface ArchivePdf {
  url: string;
  proxyUrl: string;
  sizeBytes: number;
}

interface Catalog {
  provider: { id: string; label: string };
  narrators: NarratorOption[];
  maxChunkChars: Record<Language, number>;
  ocr: OcrEngine;
  library: LibraryStatus;
}

const SAMPLE: Record<Language, string> = {
  en: "In the name of God, the Most Gracious, the Most Merciful. This is how your book will sound.",
  ur: "اللہ کے نام سے جو بڑا مہربان، نہایت رحم والا ہے۔ آپ کی کتاب اس آواز میں سنائی جائے گی۔",
};

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

export function Studio() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [book, setBook] = useState<Book | null>(null);
  const [archivePdf, setArchivePdf] = useState<ArchivePdf | null>(null);
  const [range, setRange] = useState({ from: 1, to: 1 });
  const [bookBusy, setBookBusy] = useState<string | null>(null);
  const [bookError, setBookError] = useState<string | null>(null);
  const pdf = useRef<PDFDocumentProxy | null>(null);

  const [language, setLanguage] = useState<Language>("en");
  const [narratorId, setNarratorId] = useState("");
  const [pace, setPace] = useState<Pace>(1);
  const [previewing, setPreviewing] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [job, setJob] = useState<Job>({ state: "idle" });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    fetch("/api/narrators")
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Could not load narrators.");
        setCatalog(body as Catalog);
      })
      .catch((e) => setCatalogError(messageOf(e)));
  }, []);

  // Keep a narrator of the chosen language selected.
  useEffect(() => {
    if (!catalog) return;
    const current = catalog.narrators.find((n) => n.id === narratorId);
    if (!current || current.language !== language) {
      setNarratorId(catalog.narrators.find((n) => n.language === language)?.id ?? "");
    }
  }, [catalog, language, narratorId]);

  // Free the previous audiobook's memory when a new one replaces it.
  useEffect(() => () => void (job.state === "done" && URL.revokeObjectURL(job.url)), [job]);

  const loadBook = useCallback((next: Book, archive: ArchivePdf | null = null) => {
    setBook(next);
    setArchivePdf(archive);
    setRange({ from: 1, to: next.pages.length });
    setLanguage(next.language);
    setJob({ state: "idle" });
  }, []);

  const onFile = useCallback(
    async (file: File) => {
      setBookError(null);
      const title = file.name.replace(/\.[^.]+$/, "");
      try {
        if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
          const text = cleanPage(await file.text());
          pdf.current = null;
          loadBook({ title, source: "upload", pages: [text], language: guessLanguage([text], detectLanguage(text)) });
          return;
        }
        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
          setBookError("Choose a PDF or a .txt file.");
          return;
        }
        setBookBusy("Opening the PDF…");
        const { openPdf, readTextLayer } = await import("@/lib/pdf/client");
        const doc = await openPdf(file);
        const raw = await readTextLayer(doc, (done, total) => setBookBusy(`Reading page ${done} of ${total}…`));
        const pages = raw.map(cleanPage);
        pdf.current = doc;
        loadBook({ title, source: "upload", pages, language: guessLanguage(pages, detectLanguage(pages.join("\n"))) });
      } catch (e) {
        setBookError(`This PDF could not be opened: ${messageOf(e)}`);
      } finally {
        setBookBusy(null);
      }
    },
    [loadBook],
  );

  const onArchive = useCallback(
    async (url: string) => {
      setBookError(null);
      setBookBusy("Getting the book from archive.org…");
      try {
        const res = await fetch("/api/archive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? `archive.org request failed (${res.status}).`);
        pdf.current = null;
        loadBook(body.book as Book, (body.pdf as ArchivePdf | null) ?? null);
      } catch (e) {
        setBookError(messageOf(e));
      } finally {
        setBookBusy(null);
      }
    },
    [loadBook],
  );

  const onPaste = useCallback(
    (raw: string) => {
      const text = cleanPage(raw);
      pdf.current = null;
      loadBook({ title: "Pasted text", source: "paste", pages: [text], language: detectLanguage(text) });
    },
    [loadBook],
  );

  const onOcr = useCallback(async (ocrLanguage: Language) => {
    if (!book) return;
    setBookError(null);
    setLanguage(ocrLanguage);
    try {
      let pages = book.pages;
      let { from, to } = range;
      if (!pdf.current) {
        if (!archivePdf) return;
        setBookBusy("Downloading the PDF from archive.org…");
        const { downloadArchivePdf, openPdf } = await import("@/lib/pdf/client");
        const bytes = await downloadArchivePdf(archivePdf, (loaded) =>
          setBookBusy(`Downloading the PDF from archive.org (${(loaded / 1048576).toFixed(1)} MB)…`),
        );
        pdf.current = await openPdf(bytes);
        // The PDF's pages replace archive.org's unusable text.
        const total = pdf.current.numPages;
        pages = Array.from({ length: total }, () => "");
        from = Math.min(from, total);
        to = Math.min(to, total);
        setRange({ from, to });
      }
      setBookBusy("Getting the OCR reader ready…");
      const { ocrPages } = await import("@/lib/ocr/client");
      const numbers = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      const results = await ocrPages(pdf.current, numbers, ocrLanguage, ({ page, done, total, waitingSeconds }) =>
        setBookBusy(
          waitingSeconds
            ? `The page reader is busy, so page ${page} will be tried again in ${waitingSeconds} seconds…`
            : done < total
              ? `Reading page ${page} with OCR (${done + 1} of ${total})…`
              : "Finishing OCR…",
        ),
        catalog?.ocr ?? "browser",
      );
      const updated = pages.map((p, i) => (results.has(i + 1) ? cleanPage(results.get(i + 1)!) : p));
      setBook({ ...book, pages: updated, language: ocrLanguage });
    } catch (e) {
      setBookError(`OCR stopped: ${messageOf(e)}`);
    } finally {
      setBookBusy(null);
    }
  }, [book, range, archivePdf, catalog]);

  const selectedText = useMemo(
    () => (book ? book.pages.slice(range.from - 1, range.to).join("\n\n").trim() : ""),
    [book, range],
  );

  // Judged against the chosen language, so Urdu that isn't in Urdu letters is caught.
  const quality = useMemo(
    () => (book ? assessQuality(book.pages.slice(range.from - 1, range.to), language) : null),
    [book, range, language],
  );

  const chunks = useMemo(
    () => (catalog && selectedText ? chunkText(selectedText, catalog.maxChunkChars[language]) : []),
    [catalog, selectedText, language],
  );

  const onPreview = useCallback(async () => {
    setVoiceError(null);
    setPreviewing(true);
    try {
      const audio = await synthesizeChunk(SAMPLE[language], narratorId, pace);
      const url = URL.createObjectURL(new Blob([audio as BlobPart], { type: "audio/mpeg" }));
      const player = new Audio(url);
      player.onended = player.onerror = () => {
        URL.revokeObjectURL(url);
        setPreviewing(false);
      };
      await player.play();
    } catch (e) {
      setVoiceError(messageOf(e));
      setPreviewing(false);
    }
  }, [language, narratorId, pace]);

  const onCreate = useCallback(async () => {
    if (!book || chunks.length === 0) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setVoiceError(null);
    setJob({ state: "running", done: 0, total: chunks.length });
    try {
      const parts = await synthesizeBook(
        chunks,
        narratorId,
        pace,
        ({ done, total }) => setJob({ state: "running", done, total }),
        controller.signal,
      );
      const blob = new Blob([joinMp3(parts) as BlobPart], { type: "audio/mpeg" });
      setJob({
        state: "done",
        url: URL.createObjectURL(blob),
        fileName: audioFileName(book.title),
        total: chunks.length,
        audio: blob,
      });
    } catch (e) {
      if (isAbort(e)) setJob({ state: "idle" });
      else
        setJob((j) => ({
          state: "error",
          message: messageOf(e),
          done: j.state === "running" ? j.done : 0,
          total: chunks.length,
        }));
    }
  }, [book, chunks, narratorId, pace]);

  const onSave = useCallback(
    async (audio: Blob, title: string, onProgress: (pct: number) => void) => {
      if (!catalog || !book) return;
      const { saveToLibrary } = await import("@/lib/library/client");
      await saveToLibrary(
        catalog.library.mode,
        {
          audio,
          title,
          language,
          narrator: catalog.narrators.find((n) => n.id === narratorId)?.name ?? narratorId,
          sourceUrl: book.sourceUrl,
        },
        onProgress,
      );
    },
    [catalog, book, language, narratorId],
  );

  const running = job.state === "running";
  const ready = !!book && quality === "good" && chunks.length > 0 && !!narratorId && !bookBusy;

  return (
    <>
      <Masthead current="studio" />
      <main className={styles.main}>
        <h1 className="visually-hidden">Make an audiobook</h1>
        <div className={styles.folio}>
          <div className={styles.steps}>
            <BookStep
              book={book}
              quality={quality}
              busy={bookBusy}
              error={bookError}
              canOcr={!!pdf.current || !!archivePdf}
              language={language}
              range={range}
              onRange={setRange}
              onFile={onFile}
              onArchive={onArchive}
              onPaste={onPaste}
              onOcr={onOcr}
              onClear={() => {
                abort.current?.abort();
                pdf.current = null;
                setBook(null);
                setArchivePdf(null);
                setJob({ state: "idle" });
              }}
            />
            <NarrationStep
              language={language}
              narrators={catalog?.narrators ?? []}
              narratorId={narratorId}
              pace={pace}
              minutes={selectedText ? estimateMinutes(selectedText.length / pace) : null}
              previewing={previewing}
              canCreate={ready && !running}
              running={running}
              error={voiceError ?? catalogError}
              onLanguage={setLanguage}
              onNarrator={setNarratorId}
              onPace={setPace}
              onPreview={onPreview}
              onCreate={onCreate}
            />
          </div>
          <ListenStep
            job={job}
            library={catalog?.library ?? null}
            defaultTitle={book?.title ?? ""}
            onCancel={() => abort.current?.abort()}
            onRetry={onCreate}
            onSave={onSave}
          />
        </div>
        <footer className={styles.footer}>
          {catalog && (
            <p>
              Voices by {catalog.provider.label}.{" "}
              {book && `${countChars(book.pages).toLocaleString()} characters in this book.`}
            </p>
          )}
        </footer>
      </main>
    </>
  );
}
