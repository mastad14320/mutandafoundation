import { getSupabase, getPublicMediaUrl } from "./supabase-client.js";
import { escapeHtml, formatDate, formatFileSize, setEmpty, setError, setLoading } from "./utils.js";

const container = document.querySelector("#resources-list");
const filterContainer = document.querySelector("#resource-filters");
let resources = [];
let activeCategory = "all";

async function assetUrl(asset) {
  return asset ? getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path) : "";
}

async function render() {
  const filtered = activeCategory === "all" ? resources : resources.filter((item) => (item.category || "Publication") === activeCategory);
  if (!filtered.length) {
    setEmpty(container, "No matching publications", "Try another category or check back for newly published reports.");
    return;
  }
  container.innerHTML = `<div class="resource-grid">${filtered.map((item) => `<article class="resource-card" data-resource-id="${escapeHtml(item.id)}"><div class="resource-cover" aria-hidden="true"><span>PDF</span></div><div class="resource-card-body"><span class="category-badge">${escapeHtml(item.category || "Publication")}</span><h2>${escapeHtml(item.title)}</h2>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}<p class="resource-meta"><time datetime="${escapeHtml(item.publication_date || "")}">${escapeHtml(formatDate(item.publication_date))}</time><span data-resource-size>PDF</span></p><a class="button button--navy" data-resource-download href="#">Download PDF</a></div></article>`).join("")}</div>`;

  for (const card of container.querySelectorAll("[data-resource-id]")) {
    const item = resources.find((entry) => entry.id === card.dataset.resourceId);
    const documentUrl = await assetUrl(item.document_asset);
    const coverUrl = await assetUrl(item.cover_asset);
    if (coverUrl) card.querySelector(".resource-cover").innerHTML = `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(item.cover_asset.alt_text || item.title)}" loading="lazy">`;
    const size = card.querySelector("[data-resource-size]");
    if (item.document_asset) size.textContent = formatFileSize(item.document_asset.size_bytes);
    const download = card.querySelector("[data-resource-download]");
    if (documentUrl) {
      download.href = documentUrl;
      download.setAttribute("download", "");
      download.setAttribute("target", "_blank");
      download.setAttribute("rel", "noopener noreferrer");
    } else {
      download.removeAttribute("href");
      download.setAttribute("aria-disabled", "true");
    }
  }
}

async function loadResources() {
  setLoading(container, "Loading reports and publications…");
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("resources")
      .select("*,cover_asset:media_assets!resources_cover_asset_id_fkey(*),document_asset:media_assets!resources_document_asset_id_fkey(*)")
      .eq("is_published", true)
      .order("publication_date", { ascending: false });
    if (error) throw error;
    resources = data || [];
    if (!resources.length) {
      filterContainer.innerHTML = "";
      setEmpty(container, "No publications available yet", "Final authorised reports and publications will be listed here.");
      return;
    }
    const categories = [...new Set(resources.map((item) => item.category || "Publication"))].sort();
    filterContainer.innerHTML = ["all", ...categories].map((category) => `<button type="button" class="filter-button ${category === "all" ? "is-active" : ""}" data-resource-category="${escapeHtml(category)}" aria-pressed="${category === "all"}">${category === "all" ? "All" : escapeHtml(category)}</button>`).join("");
    filterContainer.querySelectorAll("[data-resource-category]").forEach((button) => {
      button.addEventListener("click", () => {
        activeCategory = button.dataset.resourceCategory;
        filterContainer.querySelectorAll("[data-resource-category]").forEach((option) => {
          const active = option === button;
          option.classList.toggle("is-active", active);
          option.setAttribute("aria-pressed", String(active));
        });
        render();
      });
    });
    await render();
  } catch (error) {
    console.warn("Resources could not be loaded:", error.message);
    setError(container, "Final authorised reports and publications could not be loaded.");
    container.querySelector("[data-retry]")?.addEventListener("click", loadResources);
  }
}

loadResources();
