"use client";

import { Medallion } from "./Medallion";
import styles from "./studio.module.css";

export type Job =
  | { state: "idle" }
  | { state: "running"; done: number; total: number }
  | { state: "done"; url: string; fileName: string; total: number }
  | { state: "error"; message: string; done: number; total: number };

interface Props {
  job: Job;
  onCancel: () => void;
  onRetry: () => void;
}

export function ListenStep({ job, onCancel, onRetry }: Props) {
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
      </div>
    </section>
  );
}
