"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { LibraryStatus, SavedAudiobook } from "@/lib/library/types";
import { audioFileName } from "@/lib/audio/mp3";
import { Masthead } from "./Masthead";
import styles from "./studio.module.css";

type Filter = "all" | "en" | "ur";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "en", label: "English" },
  { value: "ur", label: "اردو" },
];

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h === 0) return `${Math.max(1, m)} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

interface Props {
  status: LibraryStatus;
  items: SavedAudiobook[];
  error: string | null;
}

export function Library({ status, items, error }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) => (filter === "all" || i.language === filter) && (!q || i.title.toLowerCase().includes(q)),
    );
  }, [items, filter, query]);

  return (
    <>
      <Masthead current="library" />
      <main className={styles.main}>
        <div className={styles.folio}>
          <div className={styles.libraryHead}>
            <div>
              <h1 className={styles.libraryTitle}>Library</h1>
              <p className={styles.libraryCount}>
                {items.length === 1 ? "1 audiobook" : `${items.length} audiobooks`}
              </p>
            </div>
            {items.length > 0 && (
              <div className={styles.libraryFilters}>
                <fieldset className={styles.segmented} aria-label="Language">
                  {FILTERS.map((f) => (
                    <label key={f.value} className={styles.segment}>
                      <input
                        type="radio"
                        name="filter"
                        checked={filter === f.value}
                        onChange={() => setFilter(f.value)}
                      />
                      <span className={f.value === "ur" ? styles.segmentUrdu : undefined}>{f.label}</span>
                    </label>
                  ))}
                </fieldset>
                <label className="visually-hidden" htmlFor="library-search">
                  Search titles
                </label>
                <input
                  id="library-search"
                  className={styles.input}
                  type="search"
                  dir="auto"
                  placeholder="Search titles"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            )}
          </div>

          {error && (
            <p className={`${styles.error} ${styles.libraryEmpty}`} role="alert">
              {error}
            </p>
          )}

          {!error && status.mode === "off" && (
            <div className={styles.libraryEmpty}>
              <p>The library isn’t set up on this server yet. Connect a Vercel Blob store to turn it on.</p>
            </div>
          )}

          {!error && status.mode !== "off" && items.length === 0 && (
            <div className={styles.libraryEmpty}>
              <p>No audiobooks saved yet. Make one, then choose Save to library.</p>
              <Link className={styles.buttonPrimary} href="/">
                Make an audiobook
              </Link>
            </div>
          )}

          {items.length > 0 && shown.length === 0 && (
            <div className={styles.libraryEmpty}>
              <p>No saved audiobooks match. Try another language or search.</p>
            </div>
          )}

          {shown.length > 0 && (
            <ul className={styles.libraryList}>
              {shown.map((item) => (
                <li key={item.id} className={styles.libraryItem}>
                  <div>
                    <p className={styles.itemTitle} lang={item.language} dir="auto">
                      {item.title}
                    </p>
                    <p className={styles.itemMeta}>
                      {item.language === "ur" ? "Urdu" : "English"}, read by {item.narrator},{" "}
                      {formatDuration(item.durationSeconds)}. Saved {formatDate(item.createdAt)}
                      {item.sourceUrl && (
                        <>
                          {". "}
                          <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                            Book on archive.org
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <audio controls preload="none" src={item.audioUrl} className={styles.audio} />
                  <a
                    className={styles.buttonSecondary}
                    // Vercel Blob serves a file as a download when asked; browsers ignore `download` across sites.
                    href={item.audioUrl.startsWith("https://") ? `${item.audioUrl}?download=1` : item.audioUrl}
                    download={audioFileName(item.title)}
                  >
                    Download
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  );
}
