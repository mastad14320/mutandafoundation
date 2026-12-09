import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const htmlFiles = fs.readdirSync(root).filter((name) => name.endsWith(".html"));
const jsFiles = [];
const errors = [];
const warnings = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith(".js")) jsFiles.push(file);
  }
}

walk(root);

for (const jsFile of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", jsFile], {
    encoding: "utf8",
  });
  if (result.status !== 0) {
    errors.push(`JavaScript syntax: ${path.relative(root, jsFile)}\n${result.stderr.trim()}`);
  }
}

for (const htmlName of htmlFiles) {
  const htmlPath = path.join(root, htmlName);
  const html = fs.readFileSync(htmlPath, "utf8");
  if (!/<main\b[^>]*id=["']main-content["']/i.test(html)) {
    warnings.push(`${htmlName}: missing main#main-content`);
  }
  if (!/<a\b[^>]*href=["']#main-content["']/i.test(html)) {
    warnings.push(`${htmlName}: missing skip-to-content link`);
  }
  if (htmlName === "login.html" || htmlName === "admin.html") {
    if (!/<meta\b[^>]*name=["']robots["'][^>]*noindex/i.test(html)) {
      errors.push(`${htmlName}: missing noindex robots meta`);
    }
  } else if (!/<meta\b[^>]*name=["']description["']/i.test(html)) {
    warnings.push(`${htmlName}: missing meta description`);
  }

  for (const match of html.matchAll(/\b(?:src|href)=["']([^"'#]+)["']/gi)) {
    const reference = match[1];
    if (/^(?:https?:|mailto:|tel:|data:)/i.test(reference)) continue;
    const [referencePath] = reference.split(/[?#]/);
    if (!referencePath) continue;
    const resolved = path.resolve(root, referencePath);
    if (!fs.existsSync(resolved)) {
      errors.push(`${htmlName}: broken local reference "${reference}"`);
    }
  }
}

for (const file of [
  ...jsFiles,
  ...htmlFiles.map((name) => path.join(root, name)),
  path.join(root, "js", "config.js"),
]) {
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, "utf8");
  if (/SUPABASE_SERVICE_ROLE_KEY\s*[:=]\s*["'][^"']+/i.test(content)) {
    errors.push(`${path.relative(root, file)}: possible Supabase service-role secret`);
  }
}

const migrations = fs
  .readdirSync(path.join(root, "supabase", "migrations"))
  .filter((name) => name.endsWith(".sql"))
  .map((name) => fs.readFileSync(path.join(root, "supabase", "migrations", name), "utf8"))
  .join("\n");
const signupRepairPath = path.join(root, "supabase", "migrations", "007_auth_signup_repair.sql");
const signupRepair = fs.existsSync(signupRepairPath)
  ? fs.readFileSync(signupRepairPath, "utf8")
  : "";
const profileEmailSync = fs.readFileSync(
  path.join(root, "supabase", "migrations", "004_profile_email_sync.sql"),
  "utf8",
);

for (const table of [
  "profiles",
  "media_assets",
  "site_settings",
  "leadership",
  "partnerships",
  "projects",
  "news_posts",
  "resources",
  "contact_inquiries",
]) {
  if (!new RegExp(`enable row level security`, "i").test(migrations) ||
      !migrations.includes(`alter table public.${table} enable row level security`)) {
    errors.push(`Migration: missing RLS enablement for public.${table}`);
  }
}

if (!migrations.includes("public.is_staff()")) {
  errors.push("Migration: missing staff authorization helper");
}
if (!migrations.includes("check (role in ('user', 'admin', 'editor'))")) {
  errors.push("Migration: profiles must support the restricted user role");
}
if (!migrations.includes("after insert on auth.users") ||
    !migrations.includes("assigned_role text := 'user'") ||
    !migrations.includes("new.invited_at is not null")) {
  errors.push("Migration: new auth accounts must default to the user role");
}
if (!migrations.includes("set_profile_role") ||
    !migrations.includes("grant execute on function public.set_profile_role(uuid, text) to authenticated") ||
    !migrations.includes("if not public.is_admin() then") ||
    !migrations.includes("revoke update on public.profiles from authenticated")) {
  errors.push("Migration: account role changes must use the protected admin-only database function");
}
if (!migrations.includes("add column if not exists email text") ||
    !migrations.includes("after update of email on auth.users")) {
  errors.push("Migration: staff account emails must be available and kept in sync");
}
if (!signupRepair.includes("alter column role set default 'user'") ||
    !signupRepair.includes("pg_get_constraintdef(oid) ~* '\\mrole\\M'") ||
    !signupRepair.includes("check (role in ('user', 'admin', 'editor'))") ||
    !signupRepair.includes("after insert on auth.users") ||
    !signupRepair.includes("insert into public.profiles as profile") ||
    !profileEmailSync.includes("insert into public.profiles as profile") ||
    !signupRepair.includes("on conflict (id) do update")) {
  errors.push("Migration: signup repair must allow the user role and maintain auth profiles");
}
if (!migrations.includes("'contact_settings'") ||
    !migrations.includes("Inquiries: public insert")) {
  errors.push("Migration: editable contact settings and database enquiry submission are missing");
}

const loginScript = fs.readFileSync(path.join(root, "js", "login.js"), "utf8");
if (!loginScript.includes("supabase.auth.signUp")) {
  errors.push("Login: public account signup is missing");
}
const staffAdminScript = fs.readFileSync(path.join(root, "js", "admin", "staff-admin.js"), "utf8");
if (!staffAdminScript.includes('.from("profiles")') ||
    !staffAdminScript.includes('.select("id,email,display_name,role,created_at"')) {
  errors.push("Staff Access: accounts must load from admin-readable profiles");
}
if (!staffAdminScript.includes('supabase.rpc("set_profile_role"') ||
    staffAdminScript.includes("functions.invoke")) {
  errors.push("Staff Access: role changes must not depend on an Edge Function");
}

const config = fs.readFileSync(path.join(root, "js", "config.js"), "utf8");
if (!config.includes("SUPABASE_URL = \"") || !config.includes("SUPABASE_ANON_KEY = \"")) {
  warnings.push("js/config.js: Supabase configuration fields must be populated for production");
}
if (/SUPABASE_URL\s*=\s*["'][^"']+["']/.test(config) &&
    /SUPABASE_ANON_KEY\s*=\s*["'][^"']+["']/.test(config)) {
  // Configuration is present; continue.
} else {
  warnings.push("Live Supabase environment is not configured");
}

if (errors.length) {
  console.error(`Launch check failed with ${errors.length} error(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
}
if (warnings.length) {
  console.warn(`Launch check found ${warnings.length} warning(s):`);
  warnings.forEach((warning) => console.warn(`- ${warning}`));
}
if (!errors.length) {
  console.log("Launch check passed (static checks).");
}
process.exitCode = errors.length ? 1 : 0;
