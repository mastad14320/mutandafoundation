import { getSupabase, getPublicMediaUrl } from "./supabase-client.js";
import { escapeHtml, formatDate, setEmpty, setError, setLoading } from "./utils.js";

const container = document.querySelector("#news-content");

async function assetUrl(asset) {
  return asset ? getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path) : "";
}

async function renderList(items) {
  container.innerHTML = `<div class="news-grid">${items.map((post) => `<article class="news-card" data-news-card="${escapeHtml(post.id)}"><div class="news-card-media"></div><div class="news-card-body"><time datetime="${escapeHtml(post.published_at || "")}">${escapeHtml(formatDate(post.published_at))}</time><h2><a href="?slug=${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.summary)}</p><a class="text-link" href="?slug=${encodeURIComponent(post.slug)}">Read story</a></div></article>`).join("")}</div>`;
  for (const card of container.querySelectorAll("[data-news-card]")) {
    const post = items.find((item) => item.id === card.dataset.newsCard);
    const url = await assetUrl(post?.cover_asset);
    if (url) card.querySelector(".news-card-media").innerHTML = `<img src="${escapeHtml(url)}" alt="${escapeHtml(post.cover_asset.alt_text || post.title)}" loading="lazy">`;
  }
}

async function loadNews() {
  setLoading(container, "Loading news and updates…");
  try {
    const supabase = await getSupabase();
    const slug = new URLSearchParams(location.search).get("slug");
    let query = supabase
      .from("news_posts")
      .select("*,cover_asset:media_assets(*)")
      .eq("is_published", true)
      .order("published_at", { ascending: false });
    if (slug) query = query.eq("slug", slug).limit(1);

    const { data, error } = await query;
    if (error) throw error;
    if (!data?.length) {
      setEmpty(container, slug ? "Story not found" : "No news published yet",
        slug ? "This story may have been moved or is no longer published." : "Approved news and updates will appear here when available.");
      if (slug) {
        container.querySelector(".empty-state").insertAdjacentHTML("beforeend", '<p><a class="text-link" href="news.html">Back to News</a></p>');
      }
      return;
    }
    if (slug) {
      const post = data[0];
      const url = await assetUrl(post.cover_asset);
      container.innerHTML = `<article class="article-detail"><a class="text-link" href="news.html">&larr; Back to News</a><header><time datetime="${escapeHtml(post.published_at || "")}">${escapeHtml(formatDate(post.published_at))}</time><h1>${escapeHtml(post.title)}</h1><p class="article-summary">${escapeHtml(post.summary)}</p></header>${url ? `<img class="article-cover" src="${escapeHtml(url)}" alt="${escapeHtml(post.cover_asset.alt_text || post.title)}">` : ""}<div class="article-body">${escapeHtml(post.body).replace(/\n{2,}/g, "</p><p>").replace(/\n/g, "<br>")}</div></article>`;
      document.title = `${post.title} | Mutanda Foundation – Uganda`;
    } else {
      await renderList(data);
    }
  } catch (error) {
    console.warn("News could not be loaded:", error.message);
    setError(container, "Approved news and updates could not be loaded.");
    container.querySelector("[data-retry]")?.addEventListener("click", loadNews);
  }
}

loadNews();
