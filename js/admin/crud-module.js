import { getPublicMediaUrl, getSupabase } from "../supabase-client.js";
import { escapeHtml, slugify, titleCase } from "../utils.js";

function fieldValue(item, field) {
  if (!item) return field.default ?? "";
  const value = item[field.name];
  return value ?? field.default ?? "";
}

export async function initCrudModule(config) {
  const container = document.querySelector(config.container);
  if (!container) return;

  const supabase = await getSupabase();
  let items = [];
  let mediaAssets = [];

  async function load() {
    container.innerHTML = `
      <div class="admin-module">
        <div class="module-toolbar">
          <div><h2>${escapeHtml(config.title)}</h2><p>${escapeHtml(config.description)}</p></div>
          <button class="admin-button admin-button--primary" type="button" data-add-record>Add ${escapeHtml(config.itemLabel)}</button>
        </div>
        <div class="loading-state" role="status"><span class="spinner" aria-hidden="true"></span><span>Loading ${escapeHtml(config.itemLabelPlural)}…</span></div>
      </div>
    `;
    container.querySelector("[data-add-record]").addEventListener("click", () => openForm());

    try {
      const [recordsResult, mediaResult] = await Promise.all([
        supabase.from(config.table).select("*").order(config.orderBy || "updated_at", { ascending: false }),
        supabase.from("media_assets").select("*").order("created_at", { ascending: false }),
      ]);
      if (recordsResult.error) throw recordsResult.error;
      if (mediaResult.error) throw mediaResult.error;
      items = recordsResult.data || [];
      mediaAssets = mediaResult.data || [];
      render();
    } catch (error) {
      container.querySelector(".admin-module").insertAdjacentHTML("beforeend",
        `<div class="error-state" role="alert"><p>${escapeHtml(error.message)}</p><button class="admin-button admin-button--ghost" type="button" data-retry>Try again</button></div>`);
      container.querySelector("[data-retry]")?.addEventListener("click", load);
    }
  }

  function render() {
    const module = container.querySelector(".admin-module");
    if (!module) return;
    module.querySelectorAll(".loading-state,.error-state,.empty-state,.admin-table-wrap").forEach((element) => element.remove());
    if (!items.length) {
      module.insertAdjacentHTML("beforeend",
        `<div class="empty-state"><h3>No ${escapeHtml(config.itemLabelPlural)} yet</h3><p>Choose “Add ${escapeHtml(config.itemLabel)}” to create the first record.</p></div>`);
      return;
    }

    const rows = items.map((item) => {
      const status = item.is_published
        ? '<span class="status-pill status-pill--published">Published</span>'
        : '<span class="status-pill status-pill--draft">Draft</span>';
      const primary = escapeHtml(item[config.primaryField] || "Untitled");
      const secondary = escapeHtml(config.secondaryField ? (item[config.secondaryField] || "") : "");
      return `<tr>
        <td><div class="admin-table-title">${primary}</div>${secondary ? `<small>${secondary}</small>` : ""}</td>
        ${config.tableColumns.map((column) => `<td>${escapeHtml(column.format ? column.format(item[column.field]) : (item[column.field] ?? ""))}</td>`).join("")}
        <td>${status}</td>
        <td><div class="table-actions">
          <button class="admin-button admin-button--ghost admin-button--small" type="button" data-edit-record="${escapeHtml(item.id)}">Edit</button>
          <button class="admin-button admin-button--small ${item.is_published ? "admin-button--ghost" : "admin-button--primary"}" type="button" data-publish-record="${escapeHtml(item.id)}">${item.is_published ? "Unpublish" : "Publish"}</button>
          <button class="admin-button admin-button--danger admin-button--small" type="button" data-delete-record="${escapeHtml(item.id)}">Delete</button>
        </div></td>
      </tr>`;
    }).join("");

    module.insertAdjacentHTML("beforeend", `
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>${escapeHtml(config.primaryLabel)}</th>${config.tableColumns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("")}<th>Status</th><th>Actions</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `);

    module.querySelectorAll("[data-edit-record]").forEach((button) => {
      button.addEventListener("click", () => openForm(items.find((item) => item.id === button.dataset.editRecord)));
    });
    module.querySelectorAll("[data-publish-record]").forEach((button) => {
      button.addEventListener("click", () => togglePublished(items.find((item) => item.id === button.dataset.publishRecord)));
    });
    module.querySelectorAll("[data-delete-record]").forEach((button) => {
      button.addEventListener("click", () => deleteRecord(items.find((item) => item.id === button.dataset.deleteRecord)));
    });
  }

  async function togglePublished(item) {
    if (!item) return;
    const publish = !item.is_published;
    const payload = { is_published: publish };
    if (config.publicationTimestamp) {
      payload.published_at = publish ? new Date().toISOString() : null;
    }
    const { error } = await supabase.from(config.table).update(payload).eq("id", item.id);
    if (error) {
      window.showAdminToast?.(error.message, "error");
      return;
    }
    window.showAdminToast?.(publish ? "Changes saved and live on website." : "Record moved to draft.");
    await load();
  }

  function deleteRecord(item) {
    if (!item) return;
    window.confirmAdminAction({
      title: `Delete ${config.itemLabel}?`,
      message: `Delete “${item[config.primaryField] || "this record"}”? This cannot be undone.`,
      confirmLabel: "Delete",
      action: async () => {
        const { error } = await supabase.from(config.table).delete().eq("id", item.id);
        if (error) {
          window.showAdminToast?.(error.message, "error");
          return;
        }
        window.showAdminToast?.(`${titleCase(config.itemLabel)} deleted.`);
        await load();
      },
    });
  }

  function openForm(item = null) {
    let dialog = document.querySelector(`#${config.table}-record-dialog`);
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = `${config.table}-record-dialog`;
      dialog.className = "record-dialog";
      dialog.setAttribute("aria-label", `${item ? "Edit" : "Add"} ${config.itemLabel}`);
      document.body.append(dialog);
    }

    const fields = config.fields.map((field) => {
      if (field.asset) return renderAssetField(field, item);
      const value = escapeHtml(fieldValue(item, field));
      const required = field.required ? "required" : "";
      const label = `${escapeHtml(field.label)}${field.required ? ' <span aria-hidden="true">*</span>' : ""}`;
      if (field.type === "textarea") {
        return `<div class="admin-field ${field.wide ? "admin-field--wide" : ""}">
          <label for="${escapeHtml(field.name)}">${label}</label>
          <textarea id="${escapeHtml(field.name)}" name="${escapeHtml(field.name)}" ${required}>${value}</textarea>
          ${field.help ? `<small>${escapeHtml(field.help)}</small>` : ""}
        </div>`;
      }
      if (field.options) {
        return `<div class="admin-field ${field.wide ? "admin-field--wide" : ""}">
          <label for="${escapeHtml(field.name)}">${label}</label>
          <select id="${escapeHtml(field.name)}" name="${escapeHtml(field.name)}" ${required}>
            ${field.options.map((option) => {
              const selected = String(fieldValue(item, field)) === String(option.value) ? "selected" : "";
              return `<option value="${escapeHtml(option.value)}" ${selected}>${escapeHtml(option.label)}</option>`;
            }).join("")}
          </select>
        </div>`;
      }
      return `<div class="admin-field ${field.wide ? "admin-field--wide" : ""}">
        <label for="${escapeHtml(field.name)}">${label}</label>
        <input id="${escapeHtml(field.name)}" name="${escapeHtml(field.name)}" type="${escapeHtml(field.type || "text")}" value="${value}" ${field.maxlength ? `maxlength="${field.maxlength}"` : ""} ${required}>
        ${field.help ? `<small>${escapeHtml(field.help)}</small>` : ""}
      </div>`;
    }).join("");

    dialog.innerHTML = `
      <form class="record-form" novalidate>
        <h2>${item ? "Edit" : "Add"} ${escapeHtml(config.itemLabel)}</h2>
        ${fields}
        ${config.fields.some((field) => field.asset) ? "" : ""}
        <label class="publish-toggle">
          <input type="checkbox" name="is_published" ${item?.is_published ? "checked" : ""}>
          <span><strong>Published</strong><br><small>Show this record on the public website.</small></span>
        </label>
        <div class="record-form-actions">
          <button class="admin-button admin-button--ghost" type="button" data-cancel>Cancel</button>
          <button class="admin-button admin-button--primary" type="submit">${item ? "Save changes" : `Add ${escapeHtml(config.itemLabel)}`}</button>
        </div>
      </form>
    `;

    dialog.querySelector("[data-cancel]").addEventListener("click", () => dialog.close());
    bindAssetFields(dialog, item);

    if (config.slugSource) {
      const source = dialog.querySelector(`[name="${config.slugSource}"]`);
      const slug = dialog.querySelector(`[name="slug"]`);
      if (source && slug) {
        source.addEventListener("input", () => {
          if (!item || !slug.dataset.edited) slug.value = slugify(source.value);
        });
        slug?.addEventListener("input", () => {
          slug.dataset.edited = "true";
        });
      }
    }

    const form = dialog.querySelector(".record-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      for (const field of config.fields) {
        if (field.asset && field.required) {
          const value = String(new FormData(form).get(field.name) || "").trim();
          if (!value) {
            window.showAdminToast?.(`Choose a ${field.label.toLowerCase()} before saving.`, "error");
            return;
          }
        }
      }
      const data = new FormData(form);
      const payload = {};

      for (const field of config.fields) {
        if (field.asset) {
          const value = String(data.get(field.name) || "").trim();
          payload[field.name] = value || null;
        } else if (field.type === "number") {
          const value = String(data.get(field.name) || "").trim();
          payload[field.name] = value ? Number(value) : (field.default ?? 0);
        } else if (field.type === "date") {
          payload[field.name] = String(data.get(field.name) || "").trim() || null;
        } else {
          const value = String(data.get(field.name) || "").trim();
          payload[field.name] = field.required ? value : (value || null);
        }
      }

      payload.is_published = data.has("is_published");
      if (config.publicationTimestamp) {
        payload.published_at = payload.is_published
          ? (item?.published_at || new Date().toISOString())
          : null;
      }
      if (config.slugSource) payload.slug = slugify(payload[config.slugSource]);

      const submitButton = form.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      const result = item
        ? await supabase.from(config.table).update(payload).eq("id", item.id).select("*").single()
        : await supabase.from(config.table).insert(payload).select("*").single();
      submitButton.disabled = false;
      if (result.error) {
        window.showAdminToast?.(result.error.message, "error");
        return;
      }
      dialog.close();
      window.showAdminToast?.(
        payload.is_published
          ? "Changes saved and live on website."
          : "Changes saved as a draft.",
      );
      await load();
    });

    if (!dialog.open) dialog.showModal();
  }

  function renderAssetField(field, item) {
    const assetId = fieldValue(item, field);
    const asset = mediaAssets.find((entry) => entry.id === assetId);
    return `<div class="asset-field">
      <label>${escapeHtml(field.label)}</label>
      <input type="hidden" name="${escapeHtml(field.name)}" value="${escapeHtml(assetId)}">
      <div class="asset-field-row">
        ${asset ? `<img class="asset-field-preview" data-asset-preview="${escapeHtml(field.name)}" src="" alt="${escapeHtml(asset.alt_text || field.label)}">` : `<img class="asset-field-preview" data-asset-preview="${escapeHtml(field.name)}" src="" alt="" hidden>`}
        <button class="admin-button admin-button--ghost" type="button" data-choose-asset="${escapeHtml(field.name)}">${asset ? "Change" : "Choose"} ${field.kind === "document" ? "PDF" : "image"}</button>
      </div>
      ${field.help ? `<small>${escapeHtml(field.help)}</small>` : ""}
    </div>`;
  }

  function bindAssetFields(dialog, item) {
    config.fields.filter((field) => field.asset).forEach((field) => {
      const button = dialog.querySelector(`[data-choose-asset="${field.name}"]`);
      const input = dialog.querySelector(`[name="${field.name}"]`);
      const preview = dialog.querySelector(`[data-asset-preview="${field.name}"]`);
      button?.addEventListener("click", () => {
        window.openAdminMediaPicker({
          kind: field.kind,
          title: `Choose ${field.label.toLowerCase()}`,
          onSelect: async (asset) => {
            input.value = asset.id;
            button.textContent = "Change";
            if (field.kind === "image") {
              const url = await getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path);
              preview.hidden = false;
              preview.src = url;
              preview.alt = asset.alt_text || field.label;
            } else if (preview) {
              preview.hidden = true;
            }
          },
        });
      });

      const initialId = fieldValue(item, field);
      if (initialId && preview) {
        const asset = mediaAssets.find((entry) => entry.id === initialId);
        if (asset && field.kind === "image") {
          getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path).then((url) => {
            preview.src = url;
            preview.hidden = false;
          });
        } else if (asset && field.kind === "document") {
          preview.hidden = true;
        }
      }
    });
  }

  await load();
}
