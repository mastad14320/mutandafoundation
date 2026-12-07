import { getSupabase, getPublicMediaUrl } from "./supabase-client.js";
import { escapeHtml, formatDate, safeUrl, setEmpty, setError, setLoading } from "./utils.js";

const defaultHero = {
  heading: "Welcome to Mutanda Foundation – Uganda",
  body: "MUTANDA FOUNDATION – UGANDA is committed to empowering young people, strengthening communities and promoting sustainable development through education, practical skills, leadership and collective action.",
  ctaLabel: "GET INVOLVED",
  ctaUrl: "contact.html",
  altText: "",
  focalPosition: "center center",
};

async function loadHero() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  let setting = null;
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "homepage_hero")
      .maybeSingle();
    if (error) throw error;
    setting = data?.value;
  } catch (error) {
    console.warn("Homepage hero could not be loaded:", error.message);
  }

  const value = { ...defaultHero, ...(setting || {}) };
  document.querySelector("#hero-title").textContent = value.heading || defaultHero.heading;
  const body = hero.querySelector(".hero-copy > p");
  if (body) body.textContent = value.body || defaultHero.body;
  const cta = hero.querySelector(".button-row .button--primary");
  if (cta) {
    cta.textContent = value.ctaLabel || defaultHero.ctaLabel;
    cta.setAttribute("href", safeUrl(value.ctaUrl || defaultHero.ctaUrl, "contact.html"));
  }

  if (setting?.mediaAssetId) {
    try {
      const supabase = await getSupabase();
      const { data, error } = await supabase
        .from("media_assets")
        .select("bucket,storage_path")
        .eq("id", setting.mediaAssetId)
        .maybeSingle();
      if (!error && data) {
        const url = await getPublicMediaUrl(data.bucket || "public-media", data.storage_path);
        if (url) {
          hero.style.background = `linear-gradient(110deg, rgb(7 22 47 / 94%) 0%, rgb(11 31 68 / 82%) 58%, rgb(11 31 68 / 55%) 100%), url("${escapeHtml(url)}") ${value.focalPosition || "center center"} / cover no-repeat, var(--color-navy)`;
          hero.setAttribute("role", "img");
          hero.setAttribute("aria-label", value.altText || value.heading || "Mutanda Foundation");
        }
      }
    } catch (error) {
      console.warn("Homepage hero image could not be loaded:", error.message);
    }
  }
}

async function loadCards(table, container, kind) {
  setLoading(container);
  try {
    const supabase = await getSupabase();
    const relation = kind === "project" ? "image_asset:media_assets(*)" : "cover_asset:media_assets(*)";
    const { data, error } = await supabase
      .from(table)
      .select(`*,${relation}`)
      .eq("is_published", true)
      .order(kind === "project" ? "published_at" : "published_at", { ascending: false })
      .limit(3);
    if (error) throw error;
    if (!data?.length) {
      setEmpty(container, kind === "project" ? "No projects published yet" : "No news published yet",
        kind === "project" ? "Published projects and activities will appear here once approved records are added." : "Approved news and updates will appear here when published.");
      return;
    }

    const cards = await Promise.all(data.map(async (item) => {
      const asset = kind === "project" ? item.image_asset : item.cover_asset;
      const url = asset ? (await getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path)) : "";
      const href = kind === "project" ? `projects.html#${encodeURIComponent(item.slug)}` : `news.html?slug=${encodeURIComponent(item.slug)}`;
      return `<article class="${kind === "project" ? "project-card" : "news-card"}">
        ${url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(asset.alt_text || "")}" loading="lazy">` : ""}
        <div class="${kind === "project" ? "project-card-body" : "news-card-body"}">
          ${kind === "project" ? `<span class="status-badge status--${escapeHtml(item.status)}">${escapeHtml(item.status || "Ongoing")}</span>` : `<time datetime="${escapeHtml(item.published_at || "")}">${escapeHtml(formatDate(item.published_at))}</time>`}
          <h3><a href="${href}">${escapeHtml(item.title)}</a></h3>
          <p>${escapeHtml(item.summary)}</p>
        </div>
      </article>`;
    }));
    container.innerHTML = `<div class="${kind === "project" ? "project-grid" : "news-grid"}">${cards.join("")}</div>`;
  } catch (error) {
    console.warn(`${kind} cards could not be loaded:`, error.message);
    setError(
      container,
      kind === "project"
        ? "Published projects and activities could not be loaded."
        : "Recent news and updates could not be loaded.",
    );
    container.querySelector("[data-retry]")?.addEventListener("click", () => {
      loadCards(table, container, kind);
    });
  }
}

loadHero();
loadCards("projects", document.querySelector("#featured-projects"), "project");
loadCards("news_posts", document.querySelector("#recent-news"), "news");
