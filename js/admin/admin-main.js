import { requireStaff } from "./auth-guard.js";
import { deleteUnusedMedia, openMediaPicker } from "./media-picker.js";
import { getPublicMediaUrl, getSupabase } from "../supabase-client.js";
import { escapeHtml, formatFileSize } from "../utils.js";

const auth = await requireStaff();
if (!auth) {
  // auth-guard performs the redirect.
} else {
  const { supabase, session, profile } = auth;
  document.body.hidden = false;
  document.documentElement.classList.add("admin-ready");

  const displayName = profile.display_name || session.user.email || "Staff member";
  document.querySelector("#staff-name").textContent = displayName;
  document.querySelector("#staff-avatar").textContent =
    String(displayName).trim().charAt(0).toUpperCase() || "S";

  const tabButtons = [...document.querySelectorAll("[data-tab]")];
  const panels = [...document.querySelectorAll("[data-panel]")];
  const title = document.querySelector("#admin-page-title");

  function activateTab(tabName, focus = false) {
    tabButtons.forEach((button) => {
      const active = button.dataset.tab === tabName;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      if (active && focus) button.focus();
    });

    panels.forEach((panel) => {
      const active = panel.dataset.panel === tabName;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });

    const activeButton = tabButtons.find((button) => button.dataset.tab === tabName);
    title.textContent = activeButton?.textContent.trim() || "Staff Admin";
    history.replaceState(null, "", `#${tabName}`);
    if (tabName === "media") loadMediaLibrary();
  }

  tabButtons.forEach((button, index) => {
    button.addEventListener("click", () => activateTab(button.dataset.tab));
    button.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const direction = ["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : -1;
      const next = (index + direction + tabButtons.length) % tabButtons.length;
      activateTab(tabButtons[next].dataset.tab, true);
    });
  });

  const initialTab = location.hash.slice(1);
  activateTab(tabButtons.some((button) => button.dataset.tab === initialTab) ? initialTab : "hero");

  const sidebarToggle = document.querySelector("#sidebar-toggle");
  const sidebar = document.querySelector("#admin-sidebar");
  sidebarToggle?.addEventListener("click", () => {
    const open = sidebarToggle.getAttribute("aria-expanded") === "true";
    sidebarToggle.setAttribute("aria-expanded", String(!open));
    sidebar.classList.toggle("is-open", !open);
  });

  document.querySelector("#sign-out")?.addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.replace("login.html");
  });

  const dialog = document.querySelector("#confirmation-dialog");
  const confirmButton = document.querySelector("#confirmation-confirm");
  let confirmAction = null;

  window.confirmAdminAction = ({ title: dialogTitle, message, confirmLabel = "Confirm" }) => {
    document.querySelector("#confirmation-title").textContent = dialogTitle;
    document.querySelector("#confirmation-message").textContent = message;
    confirmButton.textContent = confirmLabel;
    dialog.showModal();
  };

  dialog?.addEventListener("close", () => {
    if (dialog.returnValue === "confirm" && typeof confirmAction === "function") {
      confirmAction();
    }
    confirmAction = null;
  });

  function showToast(message, type = "success") {
    const region = document.querySelector("#toast-region");
    const toast = document.createElement("div");
    toast.className = `admin-toast admin-toast--${type}`;
    toast.setAttribute("role", type === "error" ? "alert" : "status");
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    region.append(toast);
    window.setTimeout(() => toast.remove(), 5000);
  }

  window.showAdminToast = showToast;
  window.openAdminMediaPicker = openMediaPicker;

  async function loadMediaLibrary() {
    const container = document.querySelector("#media-library");
    container.innerHTML = `
      <div class="module-toolbar">
        <div><h2>Media Library</h2><p>Images and PDFs uploaded for staff-managed content.</p></div>
        <div class="module-toolbar-actions">
          <button id="upload-image" class="admin-button admin-button--primary" type="button">Upload image</button>
          <button id="upload-document" class="admin-button admin-button--ghost" type="button">Upload PDF</button>
        </div>
      </div>
      <div class="loading-state" role="status"><span class="spinner" aria-hidden="true"></span><span>Loading media…</span></div>
    `;

    container.querySelector("#upload-image").addEventListener("click", () => {
      openMediaPicker({
        kind: "image",
        title: "Upload or choose an image",
        onSelect: () => loadMediaLibrary(),
      });
    });
    container.querySelector("#upload-document").addEventListener("click", () => {
      openMediaPicker({
        kind: "document",
        title: "Upload or choose a PDF",
        onSelect: () => loadMediaLibrary(),
      });
    });

    try {
      const { data, error } = await supabase
        .from("media_assets")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (!data?.length) {
        container.insertAdjacentHTML("beforeend", `
          <div class="empty-state"><h3>No media uploaded yet</h3><p>Use Upload media to add your first image or PDF.</p></div>
        `);
        return;
      }

      const cards = await Promise.all(data.map(async (asset) => {
        const url = await getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path);
        return `
          <article class="media-library-card">
            ${asset.kind === "image"
              ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(asset.alt_text || "")}" loading="lazy">`
              : `<a class="document-preview" href="${escapeHtml(url)}" target="_blank" rel="noopener"><span>PDF</span></a>`}
            <div class="media-library-card-body">
              <strong>${escapeHtml(asset.original_filename)}</strong>
              <small>${escapeHtml(asset.kind)} · ${escapeHtml(formatFileSize(asset.size_bytes))}</small>
              <button class="admin-button admin-button--danger admin-button--small" type="button" data-delete-media="${escapeHtml(asset.id)}">Delete</button>
            </div>
          </article>
        `;
      }));
      container.insertAdjacentHTML("beforeend", `<div class="media-library-grid">${cards.join("")}</div>`);

      container.querySelectorAll("[data-delete-media]").forEach((button) => {
        button.addEventListener("click", () => {
          const asset = data.find((item) => item.id === button.dataset.deleteMedia);
          confirmAction = async () => {
            try {
              await deleteUnusedMedia(asset);
              showToast("Media deleted.");
              loadMediaLibrary();
            } catch (error) {
              showToast(error.message, "error");
            }
          };
          window.confirmAdminAction({
            title: "Delete media?",
            message: `Delete ${asset.original_filename}? This cannot be undone.`,
            confirmLabel: "Delete",
          });
        });
      });
    } catch (error) {
      container.insertAdjacentHTML("beforeend",
        `<div class="error-state" role="alert"><p>${escapeHtml(error.message)}</p></div>`);
    }
  }

  const desktopMediaUpload = document.querySelector("#upload-media");
  if (desktopMediaUpload) desktopMediaUpload.remove();
}
