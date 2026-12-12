"use client";
import { useState } from "react";
import styles from "./SocialFeed.module.css";

export function ArchivePhoto({ src, label, reference, housing }: {
  src?: string; label: string; reference?: string; housing: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  if (src && src !== failed) return <img src={src} className={styles.cover} alt={label}
    referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setFailed(src)} />;
  if (!housing) return null;
  return <div className={styles.drawing}>
    <svg viewBox="0 0 360 112" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M0 72 Q70 19 161 68 M195 44 Q257 15 360 63 M0 91 Q42 80 114 87 M242 84 Q300 76 360 96" opacity=".48"/>
      <circle cx="266" cy="27" r="13"/><path d="M87 52 146 17 197 51 M101 45V92H255V53L217 28H163 M185 44V92 M191 53H255 M126 92V62H146V92 M207 65H235V80H207Z M74 92H285 M78 81V92 M272 72V92"/>
      <ellipse cx="78" cy="64" rx="8" ry="17"/><ellipse cx="272" cy="60" rx="7" ry="16"/>
    </svg>
    <span>Boligarkiv{reference && " · " + reference}</span>
  </div>;
}
