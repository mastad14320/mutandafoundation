import { UPLOAD_LIMITS } from "../config.js";
import { getPublicMediaUrl, getSupabase } from "../supabase-client.js";
import { escapeHtml, formatFileSize } from "../utils.js";

const dialog = document.querySelector("#media-picker-dialog");
const content = document.querySelector("#media-picker-content");
const closeButton = document.querySelector("#media-picker-close");

closeButton?.addEventListener("click", () => dialog?.close());
dialog?.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

export function validateUpload(file, kind) {
  const limits = kind === "document"
    ? { bytes: UPLOAD_LIMITS.documentBytes, types: UPLOAD_LIMITS.documentTypes }
    : { bytes: UPLOAD_LIMITS.imageBytes, types: UPLOAD_LIMITS.imageTypes };

  if (!limits.types.includes(file.type)) {
    return kind === "document"
      ? "Choose a PDF document."
      : "Choose a JPEG, PNG, or WebP image.";
  }
  if (file.size > limits.bytes) {
    return kind === "document"
      ? "The PDF must be 20 MB or smaller."
      : "The image must be 5 MB or smaller.";
  }
  return "";
}

export async function uploadMedia(file, kind, altText = "") {
  const validationError = validateUpload(file, kind);
  if (validationError) throw new Error(validationError);

  const supabase = await getSupabase();
  const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
  const storagePath = `${kind === "document" ? "documents" : "images"}/${crypto.randomUUID()}${extension ? `.${extension}` : ""}`;

  const { error: uploadError } = await supabase.storage
    .from("public-media")
    .upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) throw uploadError;

  const { data: userData } = await supabase.auth.getUser();
  const { data: asset, error: assetError } = await supabase
    .from("media_assets")
    .insert({
      storage_path: storagePath,
      bucket: "public-media",
      kind,
      original_filename: file.name,
      content_type: file.type,
      size_bytes: file.size,
      alt_text: altText || null,
      created_by: userData?.user?.id || null,
    })
    .select("*")
    .single();

  if (assetError) {
    await supabase.storage.from("public-media").remove([storagePath]);
    throw assetError;
  }

  return asset;
}

export async function openMediaPicker({ kind = "image", title = "Choose media", onSelect } = {}) {
  if (!dialog || !content) return;
  document.querySelector("#media-picker-title").textContent = title;
  content.innerHTML = `
    <div class="media-picker-toolbar">
      <label class="upload-dropzone" for="media-picker-file">
        <img id="media-picker-preview" class="upload-preview" alt="" hidden>
        <strong>Upload ${kind === "document" ? "a PDF" : "an image"}</strong>
        <span>Drag and drop or choose a file</span>
        <input id="media-picker-file" type="file" accept="${kind === "document" ? "application/pdf" : "image/jpeg,image/png,image/webp"}">
      </label>
      <p id="media-picker-upload-status" class="media-upload-status" aria-live="polite"></p>
    </div>
    <div id="media-picker-grid" class="media-picker-grid" role="status">Loading media…</div>
  `;
  dialog.showModal();

  const input = content.querySelector("#media-picker-file");
  const dropzone = content.querySelector(".upload-dropzone");
  const status = content.querySelector("#media-picker-upload-status");
  const preview = content.querySelector("#media-picker-preview");

  async function uploadFile(file) {
    if (!file) return;
    const validationError = validateUpload(file, kind);
    status.textContent = validationError;
    status.className = `media-upload-status ${validationError ? "is-error" : ""}`;
    if (validationError) return;

    try {
      input.disabled = true;
      status.textContent = `Uploading ${file.name}…`;
      status.className = "media-upload-status";
      const asset = await uploadMedia(file, kind);
      if (typeof onSelect === "function") onSelect(asset);
      dialog.close();
    } catch (error) {
      content.querySelector("#media-picker-grid").innerHTML =
        `<div class="error-state" role="alert">${escapeHtml(error.message)}</div>`;
      status.textContent = error.message;
      status.className = "media-upload-status is-error";
    } finally {
      input.disabled = false;
    }
  }

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    if (kind === "image") {
      preview.src = URL.createObjectURL(file);
      preview.hidden = false;
      preview.alt = "Preview of selected image";
    }
    uploadFile(file);
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragging");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragging");
    });
  });
  dropzone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    if (kind === "image") {
      preview.src = URL.createObjectURL(file);
      preview.hidden = false;
      preview.alt = "Preview of dropped image";
    }
    uploadFile(file);
  });

  await renderMediaGrid(kind, onSelect);
}

async function renderMediaGrid(kind, onSelect) {
  const grid = content.querySelector("#media-picker-grid");
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("media_assets")
      .select("*")
      .eq("kind", kind)
      .order("created_at", { ascending: false });
    if (error) throw error;
    if (!data?.length) {
      grid.innerHTML = `<div class="empty-state"><h3>No ${kind === "document" ? "documents" : "images"} yet</h3><p>Upload the first file above.</p></div>`;
      return;
    }

    const cards = await Promise.all(data.map(async (asset) => {
      const url = await getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path);
      return `<button type="button" class="media-picker-card" data-media-id="${escapeHtml(asset.id)}">
        ${kind === "image" ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(asset.alt_text || "")}" loading="lazy">` : `<span class="document-icon" aria-hidden="true">PDF</span>`}
        <span><strong>${escapeHtml(asset.original_filename)}</strong><small>${escapeHtml(formatFileSize(asset.size_bytes))}</small></span>
      </button>`;
    }));
    grid.innerHTML = cards.join("");
    grid.querySelectorAll("[data-media-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const asset = data.find((item) => item.id === button.dataset.mediaId);
        if (typeof onSelect === "function") onSelect(asset);
        dialog.close();
      });
    });
  } catch (error) {
    grid.innerHTML = `<div class="error-state" role="alert">${escapeHtml(error.message)}</div>`;
  }
}

export async function deleteUnusedMedia(asset) {
  const supabase = await getSupabase();

  const references = await Promise.all([
    supabase.from("leadership").select("id").eq("image_asset_id", asset.id).limit(1),
    supabase.from("partnerships").select("id").eq("logo_asset_id", asset.id).limit(1),
    supabase.from("projects").select("id").eq("image_asset_id", asset.id).limit(1),
    supabase.from("news_posts").select("id").eq("cover_asset_id", asset.id).limit(1),
    supabase.from("resources").select("id").or(`cover_asset_id.eq.${asset.id},document_asset_id.eq.${asset.id}`).limit(1),
    supabase.from("site_settings").select("key").contains("value", { mediaAssetId: asset.id }).limit(1),
  ]);
  const linked = references.some(({ data, error }) => !error && data?.length);
  if (linked) {
    throw new Error("This file is linked to published or draft content and cannot be deleted.");
  }

  const { error: tableError } = await supabase
    .from("media_assets")
    .delete()
    .eq("id", asset.id);
  if (tableError) throw tableError;
  const { error: storageError } = await supabase.storage
    .from(asset.bucket || "public-media")
    .remove([asset.storage_path]);
  if (storageError) throw storageError;
}
