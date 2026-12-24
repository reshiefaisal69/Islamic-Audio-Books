import styles from "./studio.module.css";

// An eight-pointed star (khatam), drawn as one 16-point outline so its gold
// stroke can trace progress around the shape.
const R = 92;
const r = R * (Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8));
const STAR = Array.from({ length: 16 }, (_, i) => {
  const radius = i % 2 === 0 ? R : r;
  const angle = (i * Math.PI) / 8 - Math.PI / 2;
  return `${(100 + radius * Math.cos(angle)).toFixed(2)},${(100 + radius * Math.sin(angle)).toFixed(2)}`;
}).join(" ");

const ROSETTE = Array.from({ length: 8 }, (_, i) => (i * 360) / 8);

interface Props {
  /** 0 to 1 */
  progress: number;
  state: "idle" | "running" | "done" | "error";
  label: string;
}

export function Medallion({ progress, state, label }: Props) {
  const pct = Math.round(progress * 100);
  return (
    <div className={styles.medallion} data-state={state}>
      <svg viewBox="0 0 200 200" role="img" aria-label={label}>
        <polygon className={styles.medallionTrack} points={STAR} />
        <polygon
          className={styles.medallionFill}
          points={STAR}
          pathLength={100}
          strokeDasharray={`${pct} 100`}
        />
        <g className={styles.rosette}>
          {ROSETTE.map((deg) => (
            <ellipse key={deg} cx="100" cy="72" rx="7" ry="20" transform={`rotate(${deg} 100 100)`} />
          ))}
        </g>
        <circle className={styles.medallionCore} cx="100" cy="100" r="30" />
      </svg>
      <span className={styles.medallionValue} aria-hidden="true">
        {state === "idle" ? "" : `${pct}%`}
      </span>
    </div>
  );
}
