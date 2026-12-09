import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const SUPABASE_CDN_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
let supabaseClient;

function requireConfiguration() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error(
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in js/config.js.",
    );
  }
}

export async function getSupabase() {
  requireConfiguration();

  if (supabaseClient) return supabaseClient;

  if (globalThis.supabase?.createClient) {
    supabaseClient = globalThis.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } else {
    const module = await import(SUPABASE_CDN_URL);
    if (!module.createClient) {
      throw new Error("The Supabase CDN client could not be loaded.");
    }
    supabaseClient = module.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  return supabaseClient;
}

export async function getPublicMediaUrl(bucket, storagePath) {
  if (!bucket || !storagePath) return "";
  const client = await getSupabase();
  const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
  return data?.publicUrl || "";
}
