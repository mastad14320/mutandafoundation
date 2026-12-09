# Mutanda Foundation Website – Project Context and Rules

## 1. Purpose

This repository contains the public website and staff admin portal for **Mutanda Foundation – Uganda**.

Repository:
- Owner: `Pasitechnologies`
- Name: `mutandafoundation`
- Description: `Empowering youths`
- Default branch: `main`

This context file defines mandatory implementation conventions for contributors and coding agents. `spec.md` contains the project requirements. In a conflict, stop and ask the maintainer rather than guessing or silently changing scope.

## 2. MVP Principle

Build the smallest, most user-friendly, secure, and maintainable product that solves the requested problem without build-step complexity.

This is an **MVP** built with **plain HTML, CSS, and Vanilla JavaScript** connected directly to **Supabase via CDN**. Prefer clean, intuitive admin forms and tables over a complex CMS, page builder, or framework overhead.

### MVP includes
- Public website pages (`index.html`, `about.html`, `projects.html`, `news.html`, `resources.html`, `contact.html`)
- Supabase Authentication for registered accounts (`login.html` / `admin.html`)
- Public account signup through Supabase Auth; new accounts default to the restricted `user` role
- User-friendly admin CRUD for:
  - Homepage hero & site images
  - Leadership and governance
  - Partnerships and donors
  - Projects and activities (aligned with the 6 core programme areas)
  - News and updates
  - Reports and publications
- Contact form and enquiry submission

### Explicitly out of scope unless separately approved
- Frontend build tools or frameworks (no Next.js, React, Webpack, Vite, or TypeScript compilation)
- Standalone backend servers (no Express, Fastify, Django)
- Donations, payment processing, or financial accounting
- Event booking or volunteer case-management systems
- Newsletter campaigns, public commenting, or social feeds
- Complex multi-stage editorial approval workflows

## 3. Confirmed Technology

### Frontend
- Semantic HTML5
- Modular CSS3 (using CSS Custom Properties for design tokens; mobile-first responsive layouts)
- Vanilla JavaScript (ES6+ Modules)
- Zero build step: static files served directly

### Backend & Cloud Services
- **Supabase JS Client via CDN** (`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`)
- **Supabase Auth** for email/password signup, email confirmation, and staff authentication
- **Supabase Postgres** for application data and content metadata
- **Supabase Storage** for public images and downloadable PDF publications
- **Static Hosting** (Vercel, GitHub Pages, or Netlify) with HTTPS/SSL enabled
- **Contact Form Delivery**: EmailJS / Web3Forms / Formspree or Supabase Edge Function + `contact_inquiries` table (pending maintainer confirmation)

## 4. Hosting and Environments

- GitHub stores source code (`HTML`, `CSS`, `JS`) and SQL migrations (`supabase/migrations/`).
- Static hosting deploys pull requests as previews and `main` as production.
- Public Supabase credentials (`SUPABASE_URL` and `SUPABASE_ANON_KEY`) live in a single configuration module (`js/config.js`).
- **CRITICAL SECURITY RULE:** Never put `SUPABASE_SERVICE_ROLE_KEY` or any private email API secret in frontend JavaScript or HTML files.
- The `manage-staff` Edge Function verifies the caller's Supabase session and `admin` profile role before using its server-side service-role key to list accounts or change roles.
- Configure the Edge Function's comma-separated `APP_ALLOWED_ORIGINS` secret for the deployed site. Allow the site's `/login.html` URL in Supabase Auth redirect URL settings for email confirmation.
- Separate Supabase projects should be used for development/staging and production where practical.

## 5. Roles and Authorisation

Because this is a client-side static frontend talking directly to Supabase, **UI hiding is never security**. All data access and file uploads are enforced by **Supabase Row Level Security (RLS)** and **Storage Bucket Policies**.

### Public visitor
- Views published public content (`is_published = true`)
- Downloads published reports and publications
- Submits the contact form
- Cannot access unpublished content, staff profiles, or mutate any database/storage records

### Registered user
- Creates an account with email and password through `login.html`
- Receives the `user` role automatically and remains outside the staff workspace until an admin promotes the account
- Cannot manage content, view staff-only data, or invoke staff-management functions

### Editor
- Signs in through Supabase Auth
- Creates, edits, publishes, unpublishes, and archives content across all managed sections (Hero/Images, Leadership/Governance, Partnerships/Donors, Projects/Activities, News, Publications)
- Uploads and assigns media assets
- Cannot manage staff user roles

### Admin
- Performs all Editor actions
- Manages registered account roles in `public.profiles`, promoting users to `admin` or `editor` or returning them to `user`

The initial admin account is bootstrapped in the Supabase Dashboard. Enable Supabase Auth public sign-up; a database trigger assigns each new account the `user` role. Only an admin can change account roles through the `manage-staff` Supabase Edge Function. Keep its service-role key in Supabase secrets only.

## 6. Public Information Architecture

Initial public pages:
- `index.html` — Home (Hero, Motto, Mission/Vision, 6 Core Programme Areas, Featured Projects, Recent News, CTAs)
- `about.html` — About Us (Background, Establishment, Founder Profile, Vision, Mission, Objectives, Core Values, Approach, Leadership & Governance, Verified Partnerships & Donors)
- `projects.html` — Projects and Activities (Filterable by programme area/type, with optional detail modal/view)
- `news.html` — News and Updates (List + detail view via URL parameter `?slug=...`)
- `resources.html` — Reports and Publications (Downloadable PDFs with file metadata)
- `contact.html` — Contact Us (Verified phone, email, address, working contact form, social links)

Admin pages:
- `login.html` — Staff sign-in screen
- `admin.html` — Protected, user-friendly single-page admin workspace with tabbed navigation for each content area

## 7. Brand & Content Grounding Rules

- **Official Motto:** *"Empowered Youth, Prosperous Communities, A Greater Uganda."*
- **Colours:** Navy Blue (`#0B1F44`) and Gold (`#D4AF37`) as primary brand colours, supported by Uganda-inspired accents (Black `#111827`, Yellow `#FACC15`, Red `#DC2626`) on clean light backgrounds (`#F8FAFC` / `#FFFFFF`).
- **Logo:** Use the supplied circular `MUTANDA FOUNDATION - UGANDA (EST. 2021)` logo without stretching, cropping, or altering proportions.
- **No Fabrication:** Do not invent registration numbers, office addresses, founding stories, donor logos, beneficiary statistics, or staff biographies. Leave clearly marked placeholders where the Foundation has not yet supplied final text.

## 8. Image and Media Management

### Requirements
- Staff can upload images and PDF documents through a simple drag-and-drop or file-picker UI in `admin.html`.
- Staff can replace images across Hero, Leadership, Partnerships/Donors, Projects, News, and Publications.
- Staff can assign descriptive `alt_text` to every informative image.
- Binaries are stored in **Supabase Storage** (`public-media` bucket); metadata and paths are stored in `public.media_assets`.

### Constraints
- Validate MIME type and file size in JavaScript before upload AND enforce bucket restrictions in Supabase Storage settings.
- Use unique object names (`crypto.randomUUID() + extension`) so existing files are never overwritten.
- Require confirmation before deleting assets, and block/warn if an asset is currently linked to published content.
- Recommended limits:
  - Images: max **5 MB** (`image/jpeg`, `image/png`, `image/webp`)
  - Documents: max **20 MB** (`application/pdf`)

## 9. Mandatory MVP Database Schema

Store SQL migration files in `supabase/migrations/`. Every table must have RLS enabled.

### 9.1 `profiles`
```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin', 'editor')),
  email text,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 9.2 `media_assets`
```sql
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  bucket text not null default 'public-media',
  kind text not null check (kind in ('image', 'document')),
  original_filename text not null,
  content_type text not null,
  size_bytes bigint not null,
  alt_text text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
```

### 9.3 `site_settings`
Stores editable homepage hero settings (`key = 'homepage_hero'`).
```sql
create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
```
Validated JSON keys for `homepage_hero`:
- `heading` (string)
- `body` (string)
- `ctaLabel` (string)
- `ctaUrl` (string)
- `mediaAssetId` (uuid | null)
- `altText` (string)
- `focalPosition` (string, e.g., `'center center'`, `'top center'`)

### 9.4 `leadership` (Leadership & Governance)
```sql
create table public.leadership (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'board' check (category in ('founder', 'board', 'executive', 'governance')),
  name text not null,
  title text not null,
  biography text,
  image_asset_id uuid references public.media_assets(id) on delete set null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 9.5 `partnerships` (Partnerships & Donors)
```sql
create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  partner_type text not null default 'partner' check (partner_type in ('partner', 'donor', 'sponsor')),
  name text not null,
  description text,
  website_url text,
  logo_asset_id uuid references public.media_assets(id) on delete set null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 9.6 `projects` (Projects & Activities)
```sql
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('project', 'activity')),
  programme_area text,
  title text not null,
  slug text not null unique,
  summary text not null,
  body text,
  location text,
  status text default 'ongoing' check (status in ('planned', 'ongoing', 'completed')),
  start_date date,
  end_date date,
  image_asset_id uuid references public.media_assets(id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 9.7 `news_posts` (News & Updates)
```sql
create table public.news_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null,
  body text not null,
  cover_asset_id uuid references public.media_assets(id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 9.8 `resources` (Reports & Publications)
```sql
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  category text,
  publication_date date,
  cover_asset_id uuid references public.media_assets(id) on delete set null,
  document_asset_id uuid not null references public.media_assets(id),
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 9.9 `contact_inquiries` (Optional DB Storage)
```sql
create table public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  privacy_acknowledged boolean not null default true,
  status text not null default 'new' check (status in ('new', 'reviewed', 'archived')),
  created_at timestamptz not null default now()
);
```
*(RLS Policy: `anon` can `INSERT` only; `anon` cannot `SELECT`, `UPDATE`, or `DELETE`. Only authenticated `admin`/`editor` roles can read/update inquiries.)*

## 10. Supabase RLS & Security Helper

Create a reusable SQL helper function to keep RLS policies clean and bug-free:
```sql
create or replace function public.is_staff()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('admin', 'editor')
  );
$$;
```
- **Public (`anon`) SELECT policies:** `using (is_published = true)` on `leadership`, `partnerships`, `projects`, `news_posts`, `resources`, plus `using (true)` on `site_settings` (`key = 'homepage_hero'`) and `media_assets`.
- **Staff (`authenticated` with `public.is_staff()`) policies:** Full `SELECT`, `INSERT`, `UPDATE`, `DELETE` access on content tables and `media_assets`.
- **Admin-only policies:** Only `role = 'admin'` may `INSERT`/`UPDATE`/`DELETE` rows in `public.profiles`.

## 11. Repository Structure

```text
.
├── index.html
├── about.html
├── projects.html
├── news.html
├── resources.html
├── contact.html
├── login.html
├── admin.html
├── css/
│   ├── tokens.css          # Brand colours, typography, spacing, shadows
│   ├── base.css            # Reset, layout container, semantic accessibility helpers
│   ├── components.css      # Header, footer, cards, buttons, modals, badges, alerts
│   └── admin.css           # User-friendly admin tabs, forms, preview cards, tables
├── js/
│   ├── config.js           # SUPABASE_URL, SUPABASE_ANON_KEY, upload limits
│   ├── supabase-client.js  # Initializes window.supabase CDN client
│   ├── utils.js            # HTML escaping (XSS protection), slugify, date formatting, UI states
│   ├── layout.js           # Shared public navbar, mobile menu, and footer injection
│   ├── home.js             # Loads hero settings, programme areas, featured projects & news
│   ├── about.js            # Loads leadership/governance & verified partners/donors
│   ├── projects.js         # Loads and filters projects & activities
│   ├── news.js             # Loads news list and single article view (?slug=...)
│   ├── resources.js        # Loads downloadable PDF reports & publications
│   ├── contact.js          # Validates & submits contact form with honeypot & feedback
│   └── admin/
│       ├── auth-guard.js   # Redirects unauthenticated/non-staff users to login.html
│       ├── admin-main.js   # Tab router, toast notifications, shared modal helpers
│       ├── staff-admin.js  # Admin-only account and role manager
│       ├── media-picker.js # Reusable image/PDF uploader & library modal for all forms
│       ├── hero-admin.js   # Live preview & save for homepage hero
│       ├── leadership-admin.js
│       ├── partners-admin.js
│       ├── projects-admin.js
│       ├── news-admin.js
│       └── resources-admin.js
├── assets/
│   └── logo/
│       └── mutanda-logo.png
├── supabase/
│   ├── functions/
│   │   └── manage-staff/
│   │       └── index.ts   # Admin-authorized role changes; service key stays server-side
│   └── migrations/
│       ├── 001_initial_schema.sql
│       ├── 002_rls_and_storage.sql
│       └── 003_public_signup_and_user_roles.sql
│       └── 004_profile_email_sync.sql
├── spec.md
├── context.md
└── build_phases.md
```

## 12. Coding & UI Conventions

- **XSS Prevention:** Never inject unescaped database strings into `innerHTML`. Use `textContent` or a strict `escapeHtml()` helper in `js/utils.js` for every user- or admin-entered field.
- **4-State UI Rule:** Every dynamic section (public and admin) must handle **Loading** (skeleton/spinner), **Empty** (clear friendly message), **Error** (readable alert with retry option), and **Success** states.
- **User-Friendly Admin UX:**
  - Plain English labels, helper text, and clear status pills (`Published` in green, `Draft` in amber).
  - One-click **Publish / Unpublish** toggles directly in list views.
  - Inline image thumbnails and a visual **Media Picker Modal** so staff never have to copy-paste URLs or UUIDs.
  - Live visual preview for the Homepage Hero before saving.
- **Accessibility (WCAG 2.2 AA):** Semantic landmarks (`<header>`, `<main>`, `<nav>`, `<footer>`), skip link, visible keyboard focus rings, `44×44px` minimum touch targets on mobile controls, and high-contrast overlay on hero imagery.
