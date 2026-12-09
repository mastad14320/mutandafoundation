# Mutanda Foundation Website Specification (HTML/CSS/JS + Supabase CDN MVP)

## 1. Project Overview

Create a fast, trustworthy, mobile-friendly public website and user-friendly staff admin portal for **Mutanda Foundation – Uganda** using **HTML5, CSS3, Vanilla JavaScript, and Supabase (via CDN)**.

### Source Materials & Verified Organisational Facts
- **Official Name:** MUTANDA FOUNDATION – UGANDA
- **Official Motto:** *"Empowered Youth, Prosperous Communities, A Greater Uganda."*
- **Establishment:** Logo notes `EST. 2021`; Developer Brief notes Founder **Mutanda Rakiibu** and Constitution adoption date **21 January 2021** (confirm against official Constitution before launch).
- **Six Core Programme Areas (from approved content brief):**
  1. Youth Empowerment
  2. Education and Skills Development
  3. Community Development
  4. Health and Social Welfare
  5. Leadership and Entrepreneurship
  6. Partnerships and Community Initiatives
- **Supplied Contact Placeholders (must be confirmed before public launch):**
  - Telephone: `0709458391` (reconfirm before publishing)
  - Proposed Domain: `mutandafoundation.org` (pending registration/DNS setup)
  - Proposed Email: `info@mutandafoundation.org` (pending activation)
  - Office Location: Placeholder until exact address is confirmed by the Foundation

## 2. Product Goal & MVP Principle

Deliver a clean, zero-build public website paired with an intuitive, password-protected admin portal (`admin.html`) that allows non-technical Foundation staff to update images, news, publications, governance/leadership, partnerships/donors, and projects/activities without developer assistance.

### Included in MVP
- Responsive public website (`index.html`, `about.html`, `projects.html`, `news.html`, `resources.html`, `contact.html`)
- Supabase Auth account signup and staff authentication (`login.html` + `admin.html`); new accounts receive the `user` role until an admin promotes them
- User-friendly admin management for:
  1. **Site Images & Homepage Hero** (background photo, heading, subtitle, CTA button, alt text, focal point, live preview)
  2. **Leadership & Governance** (Founder, Board of Directors, Executive & Governance profiles, order, photos)
  3. **Partnerships & Donors** (Partner/Donor name, category, description, logo, website link, display order)
  4. **Projects & Activities** (Type: Project or Activity, Programme Area, status, dates, location, summary, full description, photo)
  5. **News & Updates** (Title, auto-generated slug, summary, full article body, cover image, publish date)
  6. **Reports & Publications** (Title, category, description, publication date, optional cover image, downloadable PDF file)
  7. **Contact Information** (Public telephone, email, office location, social links, and enquiry delivery email)
- Working Contact & Partnership Enquiry Form

### Excluded from MVP
- Online donations or payment gateways
- Build pipelines, Node.js servers, or third-party CMS platforms
- Multi-stage editorial approval workflows or custom analytics dashboards

## 3. Public Pages Specification

### 3.1 Home (`index.html`)
- **Header & Navigation:** Official circular logo, links to Home, About, Projects, News, Resources, and a highlighted **Contact / Get Involved** button.
- **Dynamic Hero Section:** Admin-configurable background photo with dark navy contrast overlay, official motto badge, editable heading, supporting text, and primary CTA buttons (`GET INVOLVED`, `PARTNER WITH US`, `CONTACT US`).
- **Mission & Vision Strip:** Approved Vision and Mission statements from the content brief.
- **Our 6 Main Programme Areas:** Clean 6-card grid displaying the approved headings and descriptions from Part A of the content brief.
- **Featured Projects & Activities:** Latest 3 published items from Supabase `projects`.
- **Recent News & Updates:** Latest 3 published posts from Supabase `news_posts`.
- **Call to Action Banner:** *"Join Us in Making a Difference"* section linking to Contact and Partnerships.

### 3.2 About Us (`about.html`)
- **Background & Why the Foundation Was Established:** Approved narrative from Part B of the content brief.
- **Founder Profile:** Mutanda Rakiibu (with clearly marked placeholder for personal founding story until supplied).
- **Vision, Mission, 10 Objectives, Core Values, Approach & Commitment:** Rendered cleanly from approved brief copy.
- **Leadership & Governance Directory:** Dynamic grid grouped/badged by role (`Founder`, `Board of Directors`, `Governance & Oversight`) loaded from published `leadership` records.
- **Partnerships & Donors Showcase:** Dynamic grid displaying verified `partnerships` logos, names, and descriptions (hidden automatically with a friendly invitation message if none are published yet, ensuring unconfirmed logos are never shown).

### 3.3 Projects & Activities (`projects.html`)
- Filter tabs: **All**, **Projects**, **Activities**, plus optional filter by **Programme Area**.
- Cards displaying cover image, status badge (`Ongoing`, `Completed`, `Planned`), programme area tag, title, location, dates, and summary.
- Clicking a card opens a clean, accessible detail modal or expands full description.

### 3.4 News & Updates (`news.html`)
- List view of published posts sorted newest first (`published_at desc`).
- Clicking any post opens `news.html?slug=<post-slug>` showing the full story, cover image, publication date, and a "Back to News" link.

### 3.5 Reports & Publications (`resources.html`)
- List/grid of published documents (`resources` joined with `media_assets`).
- Displays title, category badge (e.g., *Annual Report*, *Strategic Plan*, *Policy*, *Publication*), publication date, description, file size in MB/KB, and an accessible **"Download PDF"** button.

### 3.6 Contact & Get Involved (`contact.html`)
- Displays confirmed phone, email, office location (or "To be confirmed" placeholder until signed off), and official social links.
- Interactive enquiry form with fields:
  - Full Name (required)
  - Email Address (required)
  - Phone Number (optional)
  - Enquiry Type / Subject (`General Enquiry`, `Volunteer / Get Involved`, `Partnership & Donor Enquiry`, `Media / Other`)
  - Message (required, max 2,000 chars)
  - Hidden honeypot field (`website_url`) for spam prevention
- Clear loading spinner, green confirmation banner on success, and friendly error message on failure.

## 4. User-Friendly Admin Portal (`admin.html`)

Designed specifically for non-technical Foundation staff:
- **Authentication (`login.html`):** Email/password account signup and sign-in via Supabase Auth. New accounts start as `user`; only admins and editors can access `admin.html`, and unauthenticated or unapproved users are redirected to `login.html`.
- **Clean Tabbed Navigation:**
  1. **Homepage Hero** — Edit headline, subtext, CTA button, and pick/upload background image with a **live visual preview** before clicking Save.
  2. **Leadership & Governance** — Add/edit people, choose category (`Founder`, `Board`, `Executive`, `Governance`), upload portrait, set display order, toggle Published/Draft.
  3. **Partnerships & Donors** — Add/edit partners or donors, upload logo, add website link & short description, toggle Published/Draft.
  4. **Projects & Activities** — Add/edit projects or activities, select one of the 6 Programme Areas, set dates/location/status, upload photo, toggle Published/Draft.
  5. **News & Updates** — Write articles with automatic URL slug generation, upload cover image, toggle Published/Draft.
  6. **Reports & Publications** — Upload PDF reports (up to 20 MB), add optional cover image, set category and date, toggle Published/Draft.
  7. **Media Library** — Browse all uploaded images and PDFs, edit alt text, see file sizes, and safely delete unused files.
  8. **Staff Access (admins only)** — Review registered accounts and change their role from `user` to `editor` or `admin`.
- **Built-in Safeguards for Staff:**
  - Drag-and-drop file upload with instant image preview and file-size/type feedback.
  - One-click **Publish / Unpublish** switch on every table row.
  - Confirmation modal before deleting any record or media file.
  - Automatic toast notifications (*"Changes saved and live on website"*).
  - Account role changes use a database function that verifies admin access and prevents removing the last administrator.

## 5. Security, Accessibility & SEO

- **Security:**
  - Supabase RLS enabled on every table (`profiles`, `media_assets`, `site_settings`, `leadership`, `partnerships`, `projects`, `news_posts`, `resources`, `contact_inquiries`).
  - Only `SUPABASE_URL` and `SUPABASE_ANON_KEY` exist in `js/config.js`.
  - All dynamic DOM rendering escapes HTML to eliminate XSS vulnerabilities.
  - `admin.html` and `login.html` include `<meta name="robots" content="noindex, nofollow">`.
- **Accessibility (WCAG 2.2 AA):**
  - Skip-to-content link, semantic HTML5 landmarks, logical `<h1>`–`<h3>` hierarchy, keyboard-navigable modals/tabs, visible focus states, and alt text on all informative images.
- **SEO & Performance:**
  - Unique `<title>`, `<meta name="description">`, Open Graph tags, `sitemap.xml`, and `robots.txt`.
  - Native `loading="lazy"` on below-the-fold images and lightweight modular CSS/JS with zero framework bundle overhead.
