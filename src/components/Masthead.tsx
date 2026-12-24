import styles from "./studio.module.css";

export function Masthead() {
  return (
    <header className={styles.masthead}>
      <div className={styles.mastheadInner}>
        <p className={styles.wordmarkUrdu} lang="ur" dir="rtl">
          اسلامی آڈیو کتب
        </p>
        <div>
          <h1 className={styles.wordmark}>Islamic Audio Books</h1>
          <p className={styles.tagline}>Turn a book into narrated audio, in English or Urdu.</p>
        </div>
      </div>
    </header>
  );
}
