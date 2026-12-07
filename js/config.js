// Public Supabase configuration only. Never place a service-role or private key here.
export const SUPABASE_URL = "";
export const SUPABASE_ANON_KEY = "";

// Optional public notification endpoint (for example a Formspree/Web3Forms URL).
// Never place an API secret or Supabase service-role key here.
export const CONTACT_EMAIL_HOOK_URL = "";

export const UPLOAD_LIMITS = Object.freeze({
  imageBytes: 5 * 1024 * 1024,
  documentBytes: 20 * 1024 * 1024,
  imageTypes: ["image/jpeg", "image/png", "image/webp"],
  documentTypes: ["application/pdf"],
});
