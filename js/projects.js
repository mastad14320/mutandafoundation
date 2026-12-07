import { getSupabase, getPublicMediaUrl } from "./supabase-client.js";
import { escapeHtml, formatDate, setEmpty, setError, setLoading, titleCase } from "./utils.js";

const state = { items: [], type: "all", programme: "all" };
const container = document.querySelector("#projects-list");
const programmeFilter = document.querySelector("#programme-filter");

async function assetUrl(asset) {
  return asset ? getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path) : "";
}

function projectCard(item) {
  const asset = item.image_asset;
  const image = asset?.storage_path ? `<div class="project-card-image" data-project-image="${escapeHtml(item.id)}"></div>` : "";
  return `<article class="project-card">
    ${image}
    <div class="project-card-body">
      <div class="card-meta"><span class="status-badge status--${escapeHtml(item.status)}">${escapeHtml(titleCase(item.status))}</span>${item.programme_area ? `<span class="programme-tag">${escapeHtml(item.programme_area)}</span>` : ""}</div>
      <h2>${escapeHtml(item.title)}</h2>
      ${item.location ? `<p class="card-location">${escapeHtml(item.location)}</p>` : ""}
      <p>${escapeHtml(item.summary)}</p>
      ${item.start_date || item.end_date ? `<p class="card-date">${escapeHtml(formatDate(item.start_date))}${item.end_date ? ` – ${escapeHtml(formatDate(item.end_date))}` : ""}</p>` : ""}
      <button class="text-button" type="button" data-project-id="${escapeHtml(item.id)}">View details</button>
    </div>
  </article>`;
}

async function render() {
  setLoading(container, "Loading projects and activities…");
  const filtered = state.items.filter((item) =>
    (state.type === "all" || item.type === state.type) &&
    (state.programme === "all" || item.programme_area === state.programme),
  );
  if (!filtered.length) {
    setEmpty(container, "No matching projects or activities", "Try another filter or check back for newly published work.");
    return;
  }
  container.innerHTML = `<div class="project-grid">${filtered.map(projectCard).join("")}</div>`;

  for (const imageBox of container.querySelectorAll("[data-project-image]")) {
    const item = state.items.find((entry) => entry.id === imageBox.dataset.projectImage);
    const url = await assetUrl(item?.image_asset);
    if (url) imageBox.innerHTML = `<img src="${escapeHtml(url)}" alt="${escapeHtml(item.image_asset.alt_text || item.title)}" loading="lazy">`;
  }

  container.querySelectorAll("[data-project-id]").forEach((button) => {
    button.addEventListener("click", () => openDetail(state.items.find((item) => item.id === button.dataset.projectId)));
  });
}

function openDetail(item) {
  if (!item) return;
  let dialog = document.querySelector("#project-detail");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "project-detail";
    dialog.className = "detail-dialog";
    dialog.setAttribute("aria-labelledby", "project-dialog-title");
    document.body.append(dialog);
  }
  dialog.innerHTML = `<div class="dialog-header"><h2 id="project-dialog-title">${escapeHtml(item.title)}</h2><button type="button" class="dialog-close" aria-label="Close project details">&times;</button></div><div class="dialog-body" id="project-dialog-body"></div>`;
  const body = dialog.querySelector(".dialog-body");
  body.innerHTML = `<div class="detail-meta"><span class="status-badge status--${escapeHtml(item.status)}">${escapeHtml(titleCase(item.status))}</span>${item.programme_area ? `<span>${escapeHtml(item.programme_area)}</span>` : ""}${item.location ? `<span>${escapeHtml(item.location)}</span>` : ""}</div><p>${escapeHtml(item.body || item.summary)}</p>`;
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  }, { once: true });
  if (!dialog.open) dialog.showModal();
  history.replaceState(null, "", `#${encodeURIComponent(item.slug)}`);
}

async function loadProjects() {
  setLoading(container, "Loading projects and activities…");
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("projects")
      .select("*,image_asset:media_assets(*)")
      .eq("is_published", true)
      .order("published_at", { ascending: false });
    if (error) throw error;
    state.items = data || [];
    if (!state.items.length) {
      setEmpty(container, "No projects published yet", "Published projects and activities will be listed when approved records are available.");
      return;
    }
    const programmes = [...new Set(state.items.map((item) => item.programme_area).filter(Boolean))].sort();
    programmeFilter.innerHTML = programmes.length ? `<label for="programme-select">Programme Area</label><select id="programme-select"><option value="all">All programme areas</option>${programmes.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")}</select>` : "";
    programmeFilter.querySelector("select")?.addEventListener("change", (event) => {
      state.programme = event.target.value;
      render();
    });
    await render();
    const slug = decodeURIComponent(location.hash.slice(1));
    if (slug) openDetail(state.items.find((item) => item.slug === slug));
  } catch (error) {
    console.warn("Projects could not be loaded:", error.message);
    setError(container, "Published projects and activities could not be loaded.");
    container.querySelector("[data-retry]")?.addEventListener("click", loadProjects);
  }
}

document.querySelectorAll("[data-project-type]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-project-type]").forEach((option) => {
      const active = option === button;
      option.classList.toggle("is-active", active);
      option.setAttribute("aria-pressed", String(active));
    });
    state.type = button.dataset.projectType;
    render();
  });
});

loadProjects();
