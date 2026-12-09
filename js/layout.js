const currentPage = window.location.pathname.split("/").pop() || "index.html";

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

function renderFooter() {
  const footer = document.querySelector("[data-site-footer]");
  if (!footer) return;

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
          <li>Telephone: <span>0709458391</span> <small>(to be reconfirmed)</small></li>
          <li>Email: <span>To be confirmed</span></li>
          <li>Office: <span>To be confirmed</span></li>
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
