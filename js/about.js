import { getSupabase, getPublicMediaUrl } from "./supabase-client.js";
import { escapeHtml, safeUrl, setEmpty, setError, setLoading } from "./utils.js";

async function renderAssetUrl(asset) {
  if (!asset?.storage_path) return "";
  return getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path);
}

async function loadLeadership() {
  const container = document.querySelector("#leadership-directory");
  setLoading(container, "Loading leadership profiles…");
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("leadership")
      .select("*,image_asset:media_assets(*)")
      .eq("is_published", true)
      .order("display_order", { ascending: true });
    if (error) throw error;
    if (!data?.length) {
      setEmpty(container, "No leadership profiles published", "Verified leadership and governance profiles will appear here once approved and published.");
      return;
    }

    const groups = [
      ["founder", "Founder"],
      ["board", "Board of Directors"],
      ["executive", "Executive Team"],
      ["governance", "Governance & Oversight"],
    ];
    container.innerHTML = groups.map(([key, label]) => {
      const people = data.filter((person) => person.category === key);
      if (!people.length) return "";
      return `<section class="directory-group" aria-labelledby="${key}-title"><h3 id="${key}-title">${label}</h3><div class="directory-grid">${people.map((person) => {
        const asset = person.image_asset;
        return `<article class="profile-card" data-person-id="${escapeHtml(person.id)}"><div class="profile-image"><span aria-hidden="true">${escapeHtml(person.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase())}</span></div><div class="profile-card-body"><h4>${escapeHtml(person.name)}</h4><p class="profile-title">${escapeHtml(person.title)}</p>${person.biography ? `<p>${escapeHtml(person.biography)}</p>` : ""}</div></article>`;
      }).join("")}</div></section>`;
    }).join("");

    for (const card of container.querySelectorAll(".profile-card")) {
      const person = data.find((item) => item.id === card.dataset.personId);
      const url = person ? await renderAssetUrl(person.image_asset) : "";
      if (url) {
        const image = card.querySelector(".profile-image");
        image.innerHTML = `<img src="${escapeHtml(url)}" alt="${escapeHtml(person.image_asset.alt_text || person.name)}" loading="lazy">`;
      }
    }
  } catch (error) {
    console.warn("Leadership could not be loaded:", error.message);
    setError(container, "Verified leadership profiles could not be loaded.");
    container.querySelector("[data-retry]")?.addEventListener("click", loadLeadership);
  }
}

async function loadPartnerships() {
  const container = document.querySelector("#partnership-directory");
  setLoading(container, "Loading partnerships…");
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("partnerships")
      .select("*,logo_asset:media_assets(*)")
      .eq("is_published", true)
      .order("display_order", { ascending: true });
    if (error) throw error;
    if (!data?.length) {
      setEmpty(container, "No verified partnerships published", "No unverified partner or donor logos are displayed. Verified partnerships will appear here once approved.");
      return;
    }

    container.innerHTML = `<div class="partner-grid">${data.map((partner) => `<article class="partner-card" data-partner-id="${escapeHtml(partner.id)}"><div class="partner-logo" aria-hidden="true">${escapeHtml(partner.name.slice(0, 2).toUpperCase())}</div><div><h3>${escapeHtml(partner.name)}</h3>${partner.description ? `<p>${escapeHtml(partner.description)}</p>` : ""}${partner.website_url ? `<a class="text-link" href="${escapeHtml(safeUrl(partner.website_url))}" target="_blank" rel="noopener noreferrer">Visit website</a>` : ""}</div></article>`).join("")}</div>`;
    for (const card of container.querySelectorAll("[data-partner-id]")) {
      const partner = data.find((item) => item.id === card.dataset.partnerId);
      const url = await renderAssetUrl(partner?.logo_asset);
      if (url) card.querySelector(".partner-logo").innerHTML = `<img src="${escapeHtml(url)}" alt="${escapeHtml(partner.logo_asset.alt_text || partner.name)}" loading="lazy">`;
    }
  } catch (error) {
    console.warn("Partnerships could not be loaded:", error.message);
    setError(container, "Verified partnerships could not be loaded.");
    container.querySelector("[data-retry]")?.addEventListener("click", loadPartnerships);
  }
}

loadLeadership();
loadPartnerships();
