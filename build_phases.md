# Mutanda Foundation Website — Build Phases (HTML/CSS/JS + Supabase CDN)

## Planning Basis

This roadmap delivers the **Mutanda Foundation – Uganda** MVP using **plain HTML5, CSS3, Vanilla JavaScript (ES Modules), and Supabase via CDN**, hosted on static HTTPS hosting (Vercel or GitHub Pages).

Treat phases as sequential milestones. Verify each phase before moving to the next.

---

## Phase 0 — Confirm Requirements, Copy & Governance Records

**Goal:** Lock down verified content so no placeholder or unconfirmed details go live.

**Work:**
- Confirm approved Homepage and About Us text against the Foundation's Constitution.
- Confirm official phone number (`0709458391`), active email (`info@mutandafoundation.org`), physical office address, and social media URLs.
- Collect approved Founder story (Mutanda Rakiibu), Board/Governance names, titles, photos, and any verified Partner/Donor logos.
- Confirm who will hold the primary `admin` login and which staff members need `editor` accounts.
- Confirm database-only enquiry delivery through the Supabase `contact_inquiries` table.

**Exit Criteria:** Approved content checklist signed off; unverified facts marked as placeholders.

---

## Phase 1 — Repository & Static Hosting Setup

**Goal:** Establish a clean, zero-build repository structure and live preview deployment.

**Work:**
- Create the folder structure (`index.html`, `about.html`, `projects.html`, `news.html`, `resources.html`, `contact.html`, `login.html`, `admin.html`, `css/`, `js/`, `assets/logo/`, `supabase/migrations/`).
- Place the official circular `MUTANDA FOUNDATION - UGANDA` logo in `assets/logo/` and verify crisp rendering without distortion.
- Connect the GitHub repository (`Pasitechnologies/mutandafoundation`) to Vercel or GitHub Pages for automatic preview and production deployments over HTTPS.
- Add `robots.txt` and `sitemap.xml`.

**Exit Criteria:** All HTML routes load cleanly over HTTPS with zero build step required.

---

## Phase 2 — Design System & Public Site Shell

**Goal:** Build the responsive, accessible visual foundation across all public pages.

**Work:**
- Implement `css/tokens.css` with the Foundation's Navy Blue (`#0B1F44`), Gold (`#D4AF37`), and Uganda-inspired accent palette, typography scale, and spacing tokens.
- Implement `css/base.css` and `css/components.css` (responsive navbar with mobile drawer, hero container with high-contrast overlay, programme cards, footer, skip link, focus rings).
- Implement `js/layout.js` to render consistent navigation and footer across all public pages and highlight the active page link.
- Populate static approved copy on `index.html` (Welcome, Motto, Vision, Mission, 6 Main Programme Areas, Join Us CTA) and `about.html` (Background, Establishment, Vision, Mission, 10 Objectives, 8 Core Values, Approach, Commitment).

**Exit Criteria:** Public site shell works smoothly from `320px` mobile to wide desktop with keyboard navigation and WCAG 2.2 AA contrast.

---

## Phase 3 — Supabase Database, Auth & Storage Security

**Goal:** Configure the complete backend data model and strict Row Level Security.

**Work:**
- Create the Supabase project and add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to `js/config.js` and `js/supabase-client.js` (loading `@supabase/supabase-js@2` via CDN).
- Run `supabase/migrations/001_initial_schema.sql` to create:
  - `profiles`
  - `media_assets`
  - `site_settings` (seeded with default `homepage_hero` row)
  - `leadership`
  - `partnerships`
  - `projects`
  - `news_posts`
  - `resources`
  - `contact_inquiries`
- Configure **Supabase Auth**: enable email/password sign-up and email confirmation; bootstrap the initial Admin user and insert their `admin` row into `public.profiles`.
- Create the `public-media` Storage bucket with file size and MIME type limits (5 MB images, 20 MB PDFs).
- Run `supabase/migrations/002_rls_and_storage.sql` to enforce:
  - Anonymous visitors can read only `is_published = true` rows and `public-media` files, and insert into `contact_inquiries`.
  - Only authenticated users passing `public.is_staff()` can insert, update, or delete content and upload/delete storage files.
- Run `supabase/migrations/003_public_signup_and_user_roles.sql` so new accounts automatically receive the restricted `user` role.
- Run `supabase/migrations/004_profile_email_sync.sql` to backfill account emails into admin-readable profiles. The Staff Access table reads these through the existing admin-only RLS policy, so loading email addresses does not depend on the Edge Function.
- Run `supabase/migrations/005_admin_role_management_rpc.sql` to enable authenticated admin-only role changes through Postgres while preventing self-demotion or removal of the last admin.
- Run `supabase/migrations/007_auth_signup_repair.sql` to normalize legacy profile role constraints and reinstall the auth-user profile trigger.

**Exit Criteria:** Unauthenticated API calls cannot read drafts or modify data; new accounts default to `user`, and promoted staff can sign in and pass `public.is_staff()`.

---

## Phase 4 — Public Dynamic Pages & Contact Form

**Goal:** Connect all public pages to live Supabase data with graceful Loading, Empty, Error, and Success states.

**Work:**
- `js/home.js`: Fetch `homepage_hero` settings, top 3 published `projects`, and top 3 published `news_posts`. Fall back cleanly to default hero copy/image if none is set yet.
- `js/about.js`: Fetch published `leadership` (grouped by Founder, Board, Governance) and published `partnerships` (Partners & Donors).
- `js/projects.js`: Fetch published `projects` with client-side filter buttons (`All`, `Projects`, `Activities`, and by Programme Area) plus detail view modal.
- `js/news.js`: Render published `news_posts` list and full article detail view when `?slug=...` is present.
- `js/resources.js`: Render published `resources` with category filter, file size display, and direct PDF download links.
- `js/contact.js`: Implement client-side validation, honeypot spam trap, submission to `contact_inquiries`, and clear success/error alerts.

**Exit Criteria:** All public pages render live published data, hide drafts, display friendly empty states when tables have 0 published items, and submit contact inquiries reliably.

---

## Phase 5 — Staff Login & User-Friendly Admin Shell

**Goal:** Give non-technical staff an intuitive, secure workspace to manage the site.

**Work:**
- Build `login.html` with clean email/password login, password visibility toggle, and clear error feedback.
- Build `js/admin/auth-guard.js` to verify active Supabase session + `public.profiles` staff role before displaying `admin.html`.
- Build `admin.html` and `css/admin.css` with:
  - Clean sidebar/top tab navigation (**Homepage Hero**, **Leadership & Governance**, **Partnerships & Donors**, **Projects & Activities**, **News & Updates**, **Reports & Publications**, **Media Library**, **Staff Access**).
  - An account signup form that creates `user` accounts, and an admin-only **Staff Access** view for promoting registered users to `admin` or `editor`.
  - Shared toast notification system, confirmation modals, and `js/admin/media-picker.js` (drag-and-drop uploader + visual thumbnail selector).

**Exit Criteria:** Unauthenticated visitors are redirected to `login.html`; staff can sign in, switch tabs effortlessly, upload images/PDFs, and sign out.

---

## Phase 6 — Admin Content Modules (CRUD + Live Preview)

**Goal:** Enable full create, edit, publish/unpublish, and delete workflows for every required section.

**Work:**
1. **Homepage Hero (`hero-admin.js`):** Edit heading, supporting text, CTA button label/URL, background image (via Media Picker), alt text, and focal position—with a **side-by-side live visual preview** before saving.
2. **Leadership & Governance (`leadership-admin.js`):** Add/edit board members, founder, and governance leaders with category selector, portrait upload, biography, display order, and one-click Publish toggle.
3. **Partnerships & Donors (`partners-admin.js`):** Add/edit partner and donor organisations with type (`Partner`, `Donor`, `Sponsor`), logo upload, website URL, description, display order, and Publish toggle.
4. **Projects & Activities (`projects-admin.js`):** Add/edit projects or activities, select Programme Area, set status (`Planned`, `Ongoing`, `Completed`), dates, location, photo, and Publish toggle.
5. **News & Updates (`news-admin.js`):** Add/edit news posts with automatic slug generation, cover photo upload, summary, body editor, and Publish toggle.
6. **Reports & Publications (`resources-admin.js`):** Upload PDF documents (with validation), attach optional cover image, set category and publication date, and Publish toggle.
7. **Contact Information (`contact-admin.js`):** Update the public phone, email, office location, social links, and enquiry notification recipient.

**Exit Criteria:** Staff can add, edit, publish, unpublish, and delete items in every module, and changes immediately reflect on the public website.

---

## Phase 7 — Quality, Security & Launch Handover

**Goal:** Verify end-to-end reliability, security, and staff readiness before going live.

**Work:**
- Test anonymous vs. authenticated RLS rules across every table and Storage bucket.
- Verify new signups receive only the `user` role, non-admins cannot change account roles, and admins can promote/demote accounts without removing the last admin.
- Verify XSS escaping on all text fields and confirm zero secret keys exist in frontend files.
- Test responsive layouts (`320px` mobile, tablet, desktop), keyboard navigation, broken links, and PDF downloads.
- Configure custom domain (`mutandafoundation.org`) and HTTPS once confirmed by the Foundation.
- Deliver a concise **Staff Admin Quick-Start Guide** covering login, uploading photos/PDFs, updating the homepage hero, and publishing updates.

**Exit Criteria:** Foundation reviews and approves the staging site; production site launches with verified content and staff credentials handed over.
