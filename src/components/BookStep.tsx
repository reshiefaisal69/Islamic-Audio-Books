"use client";

import { useRef, useState } from "react";
import type { Book, TextQuality } from "@/lib/book/types";
import type { Language } from "@/lib/tts/types";
import styles from "./studio.module.css";

export type BookTab = "upload" | "archive" | "paste";

interface Props {
  book: Book | null;
  quality: TextQuality | null;
  busy: string | null;
  error: string | null;
  canOcr: boolean;
  language: Language;
  range: { from: number; to: number };
  onRange: (range: { from: number; to: number }) => void;
  onFile: (file: File) => void;
  onArchive: (url: string) => void;
  onPaste: (text: string) => void;
  onOcr: (language: Language) => void;
  onClear: () => void;
}

const TABS: { id: BookTab; label: string }[] = [
  { id: "upload", label: "Upload a PDF" },
  { id: "archive", label: "archive.org link" },
  { id: "paste", label: "Paste text" },
];

export function BookStep(props: Props) {
  const { book } = props;
  return (
    <section className={styles.step} aria-labelledby="step-book">
      <h2 id="step-book" className={styles.stepTitle}>
        <span className={styles.stepNumber}>1</span> Choose a book
      </h2>
      {book ? <BookSummary {...props} book={book} /> : <BookPicker {...props} />}
    </section>
  );
}

function BookPicker({ busy, error, onFile, onArchive, onPaste }: Props) {
  const [tab, setTab] = useState<BookTab>("upload");
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);

  return (
    <div>
      <div className={styles.tabs} role="tablist" aria-label="Where the book comes from">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            className={styles.tab}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className={styles.tabPanel}>
        {tab === "upload" && (
          <label
            className={styles.dropZone}
            data-dragging={dragging || undefined}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) onFile(file);
            }}
          >
            <input
              ref={input}
              type="file"
              accept="application/pdf,.pdf,text/plain,.txt"
              className="visually-hidden"
              disabled={!!busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFile(file);
                e.target.value = "";
              }}
            />
            <span className={styles.dropTitle}>Drop a PDF here, or choose one</span>
            <span className={styles.dropHint}>The file stays on your device. Plain .txt files work too.</span>
          </label>
        )}

        {tab === "archive" && (
          <form
            className={styles.inlineForm}
            onSubmit={(e) => {
              e.preventDefault();
              if (url.trim()) onArchive(url.trim());
            }}
          >
            <label htmlFor="archive-url" className={styles.fieldLabel}>
              Link to the book on archive.org
            </label>
            <div className={styles.inlineRow}>
              <input
                id="archive-url"
                className={styles.input}
                type="url"
                inputMode="url"
                placeholder="https://archive.org/details/…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
              <button className={styles.buttonSecondary} type="submit" disabled={!!busy}>
                Get book
              </button>
            </div>
            <p className={styles.fieldHint}>
              archive.org has already read most scanned books, so their text usually comes through even when the PDF is
              only page images.
            </p>
          </form>
        )}

        {tab === "paste" && (
          <form
            className={styles.inlineForm}
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) onPaste(text);
            }}
          >
            <label htmlFor="paste-text" className={styles.fieldLabel}>
              Text to narrate
            </label>
            <textarea
              id="paste-text"
              className={styles.textarea}
              dir="auto"
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
            />
            <button className={styles.buttonSecondary} type="submit">
              Use this text
            </button>
          </form>
        )}
      </div>

      <Status busy={busy} error={error} />
    </div>
  );
}

function Status({ busy, error }: { busy: string | null; error: string | null }) {
  return (
    <>
      <p className={styles.busy} aria-live="polite">
        {busy}
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}

function problem(quality: TextQuality, language: Language): string {
  if (quality === "scanned") return "Most pages are pictures of text, so there is nothing to read aloud yet.";
  return language === "ur"
    ? "This text isn’t in Urdu letters. The book was probably made with an old Urdu font such as InPage or Jameel Noori, which stores letters as symbols, so a narrator would read out nonsense."
    : "The text in this book comes out as symbols, so a narrator would read out nonsense.";
}

function BookSummary({
  book,
  quality,
  busy,
  error,
  canOcr,
  language,
  range,
  onRange,
  onOcr,
  onClear,
}: Props & { book: Book }) {
  const preview = book.pages.slice(range.from - 1, range.to).join("\n").trim().slice(0, 700);
  const multiPage = book.pages.length > 1;
  const pageCount = book.source === "paste" ? "Pasted text" : `${book.pages.length} ${book.pages.length === 1 ? "page" : "pages"}`;
  const ocrLabel = range.from === range.to ? `page ${range.from}` : `pages ${range.from} to ${range.to}`;
  const dir = book.language === "ur" && quality === "good" ? "rtl" : "ltr";

  return (
    <div className={styles.summary}>
      <div className={styles.summaryHead}>
        <div>
          <p className={styles.bookTitle} dir="auto">
            {book.title}
          </p>
          <p className={styles.bookMeta}>
            {pageCount}
            {book.sourceUrl && (
              <>
                {", from "}
                <a href={book.sourceUrl} target="_blank" rel="noreferrer">
                  archive.org
                </a>
              </>
            )}
          </p>
        </div>
        <button type="button" className={styles.buttonQuiet} onClick={onClear} disabled={!!busy}>
          Choose another book
        </button>
      </div>

      {quality && quality !== "good" && (
        <div className={styles.notice} role="status">
          <p>{problem(quality, language)}</p>
          {canOcr ? (
            <>
              <p>
                OCR can read the words off the page images instead. Each page takes a few seconds, so try a few pages
                first. Which language is the book in?
              </p>
              <OcrButtons label={ocrLabel} busy={!!busy} current={language} onOcr={onOcr} />
            </>
          ) : (
            <p>Upload the book as a PDF, and OCR can read its pages.</p>
          )}
        </div>
      )}

      {quality === "good" && canOcr && (
        <details className={styles.ocrAgain}>
          <summary>Text below looks wrong or out of order?</summary>
          <p className={styles.fieldHint}>Read the page images with OCR instead. Which language is the book in?</p>
          <OcrButtons label={ocrLabel} busy={!!busy} current={language} onOcr={onOcr} />
        </details>
      )}

      {multiPage && (
        <fieldset className={styles.range}>
          <legend className={styles.fieldLabel}>Pages to narrate</legend>
          <label>
            From
            <input
              className={styles.inputNumber}
              type="number"
              min={1}
              max={range.to}
              value={range.from}
              onChange={(e) => onRange({ ...range, from: clamp(Number(e.target.value), 1, range.to) })}
            />
          </label>
          <label>
            to
            <input
              className={styles.inputNumber}
              type="number"
              min={range.from}
              max={book.pages.length}
              value={range.to}
              onChange={(e) => onRange({ ...range, to: clamp(Number(e.target.value), range.from, book.pages.length) })}
            />
          </label>
        </fieldset>
      )}

      {preview && (
        <figure className={styles.preview}>
          <figcaption className={styles.fieldLabel}>How the text begins</figcaption>
          <p dir={dir} lang={quality === "good" ? book.language : undefined} className={styles.previewText}>
            {preview}
            {preview.length >= 700 && "…"}
          </p>
        </figure>
      )}

      <Status busy={busy} error={error} />
    </div>
  );
}

function OcrButtons({
  label,
  busy,
  current,
  onOcr,
}: {
  label: string;
  busy: boolean;
  current: Language;
  onOcr: (language: Language) => void;
}) {
  const order: Language[] = current === "ur" ? ["ur", "en"] : ["en", "ur"];
  return (
    <div className={styles.ocrButtons}>
      {order.map((l, i) => (
        <button
          key={l}
          type="button"
          className={i === 0 ? styles.buttonSecondary : styles.buttonQuiet}
          onClick={() => onOcr(l)}
          disabled={busy}
        >
          {l === "ur" ? `Read ${label} as Urdu` : `Read ${label} as English`}
        </button>
      ))}
    </div>
  );
}

function clamp(n: number, min: number, max: number) {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min;
}
