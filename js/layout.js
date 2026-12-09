import { getSupabase } from "./supabase-client.js";
import { escapeHtml, safeUrl } from "./utils.js";

const currentPage = window.location.pathname.split("/").pop() || "index.html";

const defaultContact = {
  phone: "0709458391",
  email: "",
  officeAddress: "To be confirmed",
  facebookUrl: "",
  instagramUrl: "",
  linkedinUrl: "",
  xUrl: "",
};

async function loadContactSettings() {
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "contact_settings")
      .maybeSingle();
    if (error) throw error;
    return { ...defaultContact, ...(data?.value || {}) };
  } catch (error) {
    console.warn("Contact settings could not be loaded:", error.message);
    return defaultContact;
  }
}

function navLink(href, label) {
  const active = currentPage === href ? ' aria-current="page"' : "";
  return `<li><a href="${href}"${active}>${label}</a></li>`;
}

function renderHeader() {
  const header = document.querySelector("[data-site-header]");
  if (!header) return;

  header.innerHTML = `
    <div class="navbar container">
      <a class="brand" href="index.html" aria-label="Mutanda Foundation – Uganda home">
        <img src="assets/logo/mutanda-logo.png" alt="" width="68" height="68">
        <span class="brand-name">MUTANDA FOUNDATION<br><small>UGANDA</small></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-navigation">
        <span class="nav-toggle-icon" aria-hidden="true"></span>
        <span class="visually-hidden">Toggle navigation</span>
      </button>
      <ul class="nav-links" id="primary-navigation" aria-label="Primary navigation">
        ${navLink("index.html", "Home")}
        ${navLink("about.html", "About")}
        ${navLink("projects.html", "Projects")}
        ${navLink("news.html", "News")}
        ${navLink("resources.html", "Resources")}
        <li><a class="nav-cta" href="contact.html"${currentPage === "contact.html" ? ' aria-current="page"' : ""}>Contact / Get Involved</a></li>
      </ul>
    </div>
  `;

  const toggle = header.querySelector(".nav-toggle");
  const links = header.querySelector(".nav-links");
  toggle?.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    links?.classList.toggle("is-open", !open);
  });

  links?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      toggle?.setAttribute("aria-expanded", "false");
      links.classList.remove("is-open");
    });
  });
}

async function renderFooter() {
  const footer = document.querySelector("[data-site-footer]");
  if (!footer) return;
  const contact = await loadContactSettings();
  const phone = String(contact.phone || "").trim();
  const email = String(contact.email || "").trim();
  const office = String(contact.officeAddress || "").trim() || "To be confirmed";
  const socialLinks = [
    ["Facebook", contact.facebookUrl],
    ["Instagram", contact.instagramUrl],
    ["LinkedIn", contact.linkedinUrl],
    ["X", contact.xUrl],
  ].filter(([, url]) => String(url || "").trim());

  footer.innerHTML = `
    <div class="footer-grid container">
      <div>
        <div class="footer-brand">
          <img src="assets/logo/mutanda-logo.png" alt="" width="72" height="72">
          <span>MUTANDA FOUNDATION – UGANDA</span>
        </div>
        <p>Empowering youth and strengthening communities for a greater Uganda.</p>
      </div>
      <div>
        <h2>Explore</h2>
        <ul>
          ${navLink("about.html", "About Us")}
          ${navLink("projects.html", "Projects & Activities")}
          ${navLink("news.html", "News & Updates")}
          ${navLink("resources.html", "Reports & Publications")}
        </ul>
      </div>
      <div>
        <h2>Contact</h2>
        <ul>
          ${phone ? `<li>Telephone: <a href="tel:${escapeHtml(phone.replace(/[^+\d]/g, ""))}">${escapeHtml(phone)}</a></li>` : ""}
          ${email ? `<li>Email: <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></li>` : "<li>Email: <span>To be confirmed</span></li>"}
          <li>Office: <span>${escapeHtml(office)}</span></li>
          ${socialLinks.length ? `<li>${socialLinks.map(([label, url]) => `<a href="${escapeHtml(safeUrl(url, "#"))}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`).join(" · ")}</li>` : ""}
        </ul>
      </div>
      <div>
        <h2>Account</h2>
        <ul>
          <li><a href="login.html">Sign in</a></li>
          <li><a href="login.html#signup-title">Create account</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom container">
      <span>&copy; ${new Date().getFullYear()} Mutanda Foundation – Uganda</span>
      <span>Empowered Youth, Prosperous Communities, A Greater Uganda.</span>
    </div>
  `;
}

renderHeader();
renderFooter();
