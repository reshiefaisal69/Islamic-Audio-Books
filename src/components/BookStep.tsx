"use client";

import { useRef, useState } from "react";
import type { Book, TextQuality } from "@/lib/book/types";
import styles from "./studio.module.css";

export type BookTab = "upload" | "archive" | "paste";

interface Props {
  book: Book | null;
  quality: TextQuality | null;
  busy: string | null;
  error: string | null;
  canOcr: boolean;
  range: { from: number; to: number };
  onRange: (range: { from: number; to: number }) => void;
  onFile: (file: File) => void;
  onArchive: (url: string) => void;
  onPaste: (text: string) => void;
  onOcr: () => void;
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

function BookSummary({ book, quality, busy, error, canOcr, range, onRange, onOcr, onClear }: Props & { book: Book }) {
  const preview = book.pages.slice(range.from - 1, range.to).join("\n").trim().slice(0, 700);
  const multiPage = book.pages.length > 1;
  const pageCount = book.source === "paste" ? "Pasted text" : `${book.pages.length} ${book.pages.length === 1 ? "page" : "pages"}`;
  const ocrLabel =
    range.from === range.to ? `Read page ${range.from} with OCR` : `Read pages ${range.from} to ${range.to} with OCR`;
  const dir = book.language === "ur" ? "rtl" : "ltr";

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
          <p>
            {quality === "scanned"
              ? "Most pages are pictures of text, so there is nothing to read aloud yet."
              : "The text in this PDF uses an old font encoding and comes out as symbols."}
          </p>
          {canOcr ? (
            <>
              <p>OCR can read the words off the pages. Set the book’s language in step 2 first.</p>
              <button type="button" className={styles.buttonSecondary} onClick={onOcr} disabled={!!busy}>
                {ocrLabel}
              </button>
            </>
          ) : (
            <p>Download the PDF from archive.org and upload it here, and OCR can read its pages.</p>
          )}
        </div>
      )}

      {quality === "good" && canOcr && (
        <p className={styles.fieldHint}>
          Text below looks wrong or out of order?
          <button type="button" className={styles.linkButton} onClick={onOcr} disabled={!!busy}>
            {ocrLabel}
          </button>
          instead.
        </p>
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
          <p dir={dir} lang={book.language} className={styles.previewText}>
            {preview}
            {preview.length >= 700 && "…"}
          </p>
        </figure>
      )}

      <Status busy={busy} error={error} />
    </div>
  );
}

function clamp(n: number, min: number, max: number) {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min;
}
