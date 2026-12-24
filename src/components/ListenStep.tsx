"use client";

import { useState } from "react";
import type { LibraryStatus } from "@/lib/library/types";
import { Medallion } from "./Medallion";
import styles from "./studio.module.css";

export type Job =
  | { state: "idle" }
  | { state: "running"; done: number; total: number }
  | { state: "done"; url: string; fileName: string; total: number; audio: Blob }
  | { state: "error"; message: string; done: number; total: number };

export interface SaveDetails {
  title: string;
}

interface Props {
  job: Job;
  library: LibraryStatus | null;
  defaultTitle: string;
  onCancel: () => void;
  onRetry: () => void;
  onSave: (audio: Blob, title: string, onProgress: (pct: number) => void) => Promise<void>;
}

export function ListenStep({ job, library, defaultTitle, onCancel, onRetry, onSave }: Props) {
  const progress =
    job.state === "done" ? 1 : job.state === "running" || job.state === "error" ? job.done / Math.max(1, job.total) : 0;
  const label =
    job.state === "running"
      ? `Narrating part ${Math.min(job.done + 1, job.total)} of ${job.total}`
      : job.state === "done"
        ? "Your audiobook is ready"
        : job.state === "error"
          ? "Narration stopped"
          : "Your audiobook appears here";

  return (
    <section className={styles.listen} aria-labelledby="step-listen">
      <Medallion progress={progress} state={job.state} label={label} />
      <div className={styles.listenBody}>
        <h2 id="step-listen" className={styles.stepTitle}>
          <span className={styles.stepNumber}>3</span> Listen
        </h2>
        <p className={styles.listenStatus} aria-live="polite">
          {label}
        </p>

        {job.state === "idle" && (
          <p className={styles.fieldHint}>Choose a book and a narrator, then create the audiobook.</p>
        )}

        {job.state === "running" && (
          <button type="button" className={styles.buttonQuiet} onClick={onCancel}>
            Stop narrating
          </button>
        )}

        {job.state === "error" && (
          <>
            <p className={styles.error} role="alert">
              {job.message}
            </p>
            <button type="button" className={styles.buttonSecondary} onClick={onRetry}>
              Try again
            </button>
          </>
        )}

        {job.state === "done" && (
          <div className={styles.player}>
            <audio controls src={job.url} preload="metadata" className={styles.audio} />
            <a className={styles.buttonPrimary} href={job.url} download={job.fileName}>
              Download MP3
            </a>
          </div>
        )}

        {job.state === "done" && library && library.mode !== "off" && library.saving && (
          <SaveToLibrary key={job.url} audio={job.audio} defaultTitle={defaultTitle} onSave={onSave} />
        )}
      </div>
    </section>
  );
}

type SaveState = { kind: "idle" } | { kind: "saving"; pct: number } | { kind: "saved" } | { kind: "error"; message: string };

function SaveToLibrary({
  audio,
  defaultTitle,
  onSave,
}: {
  audio: Blob;
  defaultTitle: string;
  onSave: Props["onSave"];
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [state, setState] = useState<SaveState>({ kind: "idle" });

  if (state.kind === "saved") {
    return (
      <p className={styles.saved} role="status">
        Saved to the library. <a href="/library">Open the library</a>
      </p>
    );
  }

  return (
    <form
      className={styles.saveForm}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        setState({ kind: "saving", pct: 0 });
        try {
          await onSave(audio, title.trim(), (pct) => setState({ kind: "saving", pct }));
          setState({ kind: "saved" });
        } catch (err) {
          setState({ kind: "error", message: err instanceof Error ? err.message : String(err) });
        }
      }}
    >
      <label htmlFor="save-title" className={styles.fieldLabel}>
        Save to the library as
      </label>
      <div className={styles.inlineRow}>
        <input
          id="save-title"
          className={styles.input}
          dir="auto"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          required
          disabled={state.kind === "saving"}
        />
        <button type="submit" className={styles.buttonSecondary} disabled={state.kind === "saving"}>
          {state.kind === "saving" ? `Saving… ${Math.round(state.pct)}%` : "Save to library"}
        </button>
      </div>
      {state.kind === "error" && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
