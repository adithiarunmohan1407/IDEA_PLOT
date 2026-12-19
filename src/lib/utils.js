// ============================================================
// Small shared utilities (framework-agnostic)
// ============================================================

/** Class-name joiner. */
export function cn(...parts) {
  return parts.filter(Boolean).join(" ");
}

/** "3 minutes ago" style timestamps. */
export function timeAgo(date) {
  const d = date instanceof Date ? date : new Date(date);
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minute${m > 1 ? "s" : ""} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`;
  return `${Math.floor(months / 12)} year${months >= 24 ? "s" : ""} ago`;
}

/** Human date, e.g. "18 Dec 2026". */
export function formatDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Initials for avatars. */
export function initials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/** Rough reading time for project descriptions. */
export function readingTime(text = "") {
  const words = String(text).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Format an hour budget as "≈ 420 h". */
export function formatHours(h) {
  if (!h) return null;
  return `≈ ${h} h`;
}
