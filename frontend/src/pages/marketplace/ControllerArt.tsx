import styles from './ControllerArt.module.css';

export function ControllerArt() {
  return (
    <div className={styles.art} aria-hidden="true">
      <div className={styles.orbit} />
      <div className={styles.controller}>
        <span className={styles.direction} />
        <span className={styles.buttons} />
      </div>
    </div>
  );
}
