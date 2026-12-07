export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function slugify(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDate(value, options = {}) {
  if (!value) return "Date to be confirmed";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return "Date to be confirmed";
  return new Intl.DateTimeFormat("en-UG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatFileSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return "Size unavailable";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function titleCase(value) {
  return String(value ?? "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function setLoading(container, message = "Loading…") {
  if (!container) return;
  container.innerHTML = `<div class="loading-state" role="status"><span class="spinner" aria-hidden="true"></span><span>${escapeHtml(message)}</span></div>`;
}

export function setEmpty(container, title, message) {
  if (!container) return;
  container.innerHTML = `<div class="empty-state"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(message)}</p></div>`;
}

export function setError(container, message, retryLabel = "Try again") {
  if (!container) return;
  container.innerHTML = `<div class="error-state" role="alert"><p>${escapeHtml(message)}</p><button class="button button--navy" type="button" data-retry>${escapeHtml(retryLabel)}</button></div>`;
}

export function mediaUrl(storagePath, mediaAsset) {
  if (!storagePath) return "";
  if (mediaAsset?.publicUrl) return mediaAsset.publicUrl;
  return storagePath;
}

export function safeUrl(value, fallback = "#") {
  const url = String(value || "").trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url) || (!url.includes(":") && /^(\/|\.{0,2}\/|[a-z0-9#?._/-]+$)/i.test(url))) {
    return url;
  }
  return fallback;
}
