import { getPublicMediaUrl, getSupabase } from "../supabase-client.js";
import { escapeHtml, safeUrl } from "../utils.js";

const defaultHero = {
  heading: "Welcome to Mutanda Foundation – Uganda",
  body: "MUTANDA FOUNDATION – UGANDA is committed to empowering young people, strengthening communities and promoting sustainable development.",
  ctaLabel: "GET INVOLVED",
  ctaUrl: "contact.html",
  mediaAssetId: null,
  altText: "",
  focalPosition: "center center",
};

export async function initHeroAdmin() {
  const container = document.querySelector("#panel-hero");
  if (!container) return;
  const supabase = await getSupabase();

  container.innerHTML = `
    <div class="hero-admin-layout">
      <form class="hero-admin-form" novalidate>
        <h2>Homepage hero</h2>
        <div class="admin-field"><label for="hero-heading">Headline <span aria-hidden="true">*</span></label><input id="hero-heading" name="heading" maxlength="160" required></div>
        <div class="admin-field admin-field--wide"><label for="hero-body">Supporting text <span aria-hidden="true">*</span></label><textarea id="hero-body" name="body" maxlength="500" required></textarea></div>
        <div class="admin-field"><label for="hero-cta-label">CTA label</label><input id="hero-cta-label" name="ctaLabel" maxlength="40"></div>
        <div class="admin-field"><label for="hero-cta-url">CTA link</label><input id="hero-cta-url" name="ctaUrl" maxlength="500"></div>
        <div class="asset-field">
          <label>Background image</label>
          <input type="hidden" name="mediaAssetId" value="">
          <div class="asset-field-row">
            <img class="asset-field-preview" data-hero-preview hidden alt="">
            <button class="admin-button admin-button--ghost" type="button" data-choose-hero-image>Choose image</button>
          </div>
        </div>
        <div class="admin-field"><label for="hero-alt">Image alt text</label><input id="hero-alt" name="altText" maxlength="250"></div>
        <div class="admin-field"><label for="hero-focal">Image focal position</label>
          <select id="hero-focal" name="focalPosition">
            <option value="center center">Center</option>
            <option value="top center">Top</option>
            <option value="bottom center">Bottom</option>
            <option value="left center">Left</option>
            <option value="right center">Right</option>
          </select>
        </div>
        <div class="record-form-actions"><button class="admin-button admin-button--primary" type="submit">Save hero</button></div>
      </form>
      <section class="hero-admin-preview" aria-labelledby="hero-preview-title">
        <h2 id="hero-preview-title">Live preview</h2>
        <div class="hero-preview-canvas" data-preview-canvas>
          <div>
            <span class="motto-badge">Empowered Youth, Prosperous Communities, A Greater Uganda.</span>
            <h2 data-preview-heading></h2>
            <p data-preview-body></p>
            <span class="admin-button admin-button--primary" data-preview-cta></span>
          </div>
        </div>
      </section>
    </div>
  `;

  const form = container.querySelector(".hero-admin-form");
  const canvas = container.querySelector("[data-preview-canvas]");
  const previewImage = container.querySelector("[data-hero-preview]");
  let mediaAssetId = "";

  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "homepage_hero")
      .maybeSingle();
    if (error) throw error;
    const value = { ...defaultHero, ...(data?.value || {}) };
    for (const name of ["heading", "body", "ctaLabel", "ctaUrl", "altText", "focalPosition"]) {
      if (form.elements[name]) form.elements[name].value = value[name] || "";
    }
    mediaAssetId = value.mediaAssetId || "";
    form.elements.mediaAssetId.value = mediaAssetId;
    if (mediaAssetId) {
      const { data: asset } = await supabase
        .from("media_assets")
        .select("*")
        .eq("id", mediaAssetId)
        .maybeSingle();
      if (asset) {
        const url = await getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path);
        if (url) {
          previewImage.src = url;
          previewImage.hidden = false;
          canvas.style.backgroundImage = `linear-gradient(110deg, rgb(7 22 47 / 94%), rgb(11 31 68 / 62%)), url("${escapeHtml(url)}")`;
          canvas.style.backgroundPosition = value.focalPosition || "center center";
        }
      }
    }
  } catch (error) {
    window.showAdminToast?.(error.message, "error");
  }

  function updatePreview() {
    const data = new FormData(form);
    container.querySelector("[data-preview-heading]").textContent =
      String(data.get("heading") || defaultHero.heading);
    container.querySelector("[data-preview-body]").textContent =
      String(data.get("body") || defaultHero.body);
    container.querySelector("[data-preview-cta]").textContent =
      String(data.get("ctaLabel") || defaultHero.ctaLabel);
  }

  form.addEventListener("input", updatePreview);
  form.addEventListener("change", () => {
    updatePreview();
    canvas.style.backgroundPosition = form.elements.focalPosition.value || "center center";
  });
  updatePreview();

  container.querySelector("[data-choose-hero-image]").addEventListener("click", () => {
    window.openAdminMediaPicker({
      kind: "image",
      title: "Choose homepage hero image",
      onSelect: async (asset) => {
        mediaAssetId = asset.id;
        form.elements.mediaAssetId.value = asset.id;
        const url = await getPublicMediaUrl(asset.bucket || "public-media", asset.storage_path);
        previewImage.src = url;
        previewImage.hidden = false;
        previewImage.alt = asset.alt_text || "Homepage hero background";
        canvas.style.backgroundImage = `linear-gradient(110deg, rgb(7 22 47 / 94%), rgb(11 31 68 / 62%)), url("${escapeHtml(url)}")`;
        canvas.style.backgroundPosition = form.elements.focalPosition.value || "center center";
      },
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const value = {
      heading: String(data.get("heading") || "").trim(),
      body: String(data.get("body") || "").trim(),
      ctaLabel: String(data.get("ctaLabel") || "").trim() || defaultHero.ctaLabel,
      ctaUrl: safeUrl(String(data.get("ctaUrl") || "").trim(), defaultHero.ctaUrl),
      mediaAssetId: mediaAssetId || null,
      altText: String(data.get("altText") || "").trim(),
      focalPosition: String(data.get("focalPosition") || "center center"),
    };
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key: "homepage_hero", value }, { onConflict: "key" });
    submitButton.disabled = false;
    if (error) {
      window.showAdminToast?.(error.message, "error");
      return;
    }
    window.showAdminToast?.("Changes saved and live on website.");
  });
}
