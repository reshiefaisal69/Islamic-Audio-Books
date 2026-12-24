"use client";

import { LANGUAGES, type Language, type Pace } from "@/lib/tts/types";
import styles from "./studio.module.css";

export interface NarratorOption {
  id: string;
  name: string;
  language: Language;
  accent: string;
}

interface Props {
  language: Language;
  narrators: NarratorOption[];
  narratorId: string;
  pace: Pace;
  minutes: number | null;
  previewing: boolean;
  canCreate: boolean;
  running: boolean;
  error: string | null;
  onLanguage: (l: Language) => void;
  onNarrator: (id: string) => void;
  onPace: (p: Pace) => void;
  onPreview: () => void;
  onCreate: () => void;
}

const PACES: { value: Pace; label: string }[] = [
  { value: 0.9, label: "Slower" },
  { value: 1, label: "Normal" },
  { value: 1.1, label: "Faster" },
];

export function NarrationStep(p: Props) {
  const options = p.narrators.filter((n) => n.language === p.language);
  return (
    <section className={styles.step} aria-labelledby="step-voice">
      <h2 id="step-voice" className={styles.stepTitle}>
        <span className={styles.stepNumber}>2</span> Choose a narrator
      </h2>

      <fieldset className={styles.segmented}>
        <legend className={styles.fieldLabel}>Language of the book</legend>
        {LANGUAGES.map((l) => (
          <label key={l.code} className={styles.segment}>
            <input
              type="radio"
              name="language"
              value={l.code}
              checked={p.language === l.code}
              onChange={() => p.onLanguage(l.code)}
              disabled={p.running}
            />
            <span lang={l.code} className={l.code === "ur" ? styles.segmentUrdu : undefined}>
              {l.nativeLabel}
            </span>
          </label>
        ))}
      </fieldset>

      <div className={styles.field}>
        <label htmlFor="narrator" className={styles.fieldLabel}>
          Narrator
        </label>
        <div className={styles.inlineRow}>
          <select
            id="narrator"
            className={styles.select}
            value={p.narratorId}
            onChange={(e) => p.onNarrator(e.target.value)}
            disabled={p.running || options.length === 0}
          >
            {options.length === 0 && <option value="">Loading narrators…</option>}
            {options.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}, {n.accent}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={p.onPreview}
            disabled={!p.narratorId || p.previewing || p.running}
          >
            {p.previewing ? "Playing…" : "Hear a sample"}
          </button>
        </div>
      </div>

      <fieldset className={styles.segmented}>
        <legend className={styles.fieldLabel}>Pace</legend>
        {PACES.map((option) => (
          <label key={option.value} className={styles.segment}>
            <input
              type="radio"
              name="pace"
              value={option.value}
              checked={p.pace === option.value}
              onChange={() => p.onPace(option.value)}
              disabled={p.running}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>

      <div className={styles.createRow}>
        <button type="button" className={styles.buttonPrimary} onClick={p.onCreate} disabled={!p.canCreate}>
          Create audiobook
        </button>
        {p.minutes !== null && (
          <p className={styles.fieldHint}>
            About {p.minutes} {p.minutes === 1 ? "minute" : "minutes"} of audio
          </p>
        )}
      </div>
      {p.error && (
        <p className={styles.error} role="alert">
          {p.error}
        </p>
      )}
    </section>
  );
}
