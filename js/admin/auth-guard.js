import { getSupabase } from "../supabase-client.js";

export async function requireStaff({ redirect = true } = {}) {
  try {
    const supabase = await getSupabase();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;

    const session = sessionData?.session;
    if (!session) {
      if (redirect) window.location.replace("login.html");
      return null;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role,display_name")
      .eq("id", session.user.id)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profile || !["admin", "editor"].includes(profile.role)) {
      await supabase.auth.signOut();
      if (redirect) window.location.replace("login.html");
      return null;
    }

    supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" || event === "USER_DELETED") {
        window.location.replace("login.html");
      }
    });

    return { supabase, session, profile };
  } catch (error) {
    console.error("Staff authentication could not be verified:", error);
    if (redirect) window.location.replace("login.html");
    return null;
  }
}
