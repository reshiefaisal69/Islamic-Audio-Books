import Link from "next/link";
import styles from "./studio.module.css";

export function Masthead({ current }: { current: "studio" | "library" }) {
  return (
    <header className={styles.masthead}>
      <div className={styles.mastheadInner}>
        <p className={styles.wordmarkUrdu} lang="ur" dir="rtl">
          اسلامی آڈیو کتب
        </p>
        <div className={styles.mastheadText}>
          <p className={styles.wordmark}>Islamic Audio Books</p>
          <p className={styles.tagline}>Turn a book into narrated audio, in English or Urdu.</p>
        </div>
        <nav className={styles.nav} aria-label="Main">
          <Link href="/" aria-current={current === "studio" ? "page" : undefined}>
            Make an audiobook
          </Link>
          <Link href="/library" aria-current={current === "library" ? "page" : undefined}>
            Library
          </Link>
        </nav>
      </div>
    </header>
  );
}
