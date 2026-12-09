import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function respond(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin },
  });
}

Deno.serve(async (request) => {
  const allowedOrigins = (Deno.env.get("APP_ALLOWED_ORIGINS") || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const requestOrigin = request.headers.get("Origin") || "";

  if (!allowedOrigins.length) {
    console.error("APP_ALLOWED_ORIGINS is not configured.");
    return respond({ error: "Staff invitations are not configured." }, 500, "null");
  }
  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    return respond({ error: "This website is not allowed to send staff invitations." }, 403, "null");
  }
  if (request.method === "OPTIONS") {
    return new Response("ok", {
      headers: { ...corsHeaders, "Access-Control-Allow-Origin": requestOrigin },
    });
  }
  if (request.method !== "POST") {
    return respond({ error: "Method not allowed." }, 405, requestOrigin);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const appBaseUrl = Deno.env.get("APP_BASE_URL")?.replace(/\/+$/, "");
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !appBaseUrl) {
    console.error("One or more required invite-staff secrets/settings are missing.");
    return respond({ error: "Staff invitations are not configured." }, 500, requestOrigin);
  }

  let inviteRedirectUrl: string;
  try {
    const appUrl = new URL(appBaseUrl);
    if (
      !allowedOrigins.includes(appUrl.origin) ||
      appUrl.pathname !== "/" ||
      appUrl.search ||
      appUrl.hash ||
      (appUrl.protocol !== "https:" && appUrl.hostname !== "localhost" && appUrl.hostname !== "127.0.0.1")
    ) {
      throw new Error("APP_BASE_URL must be an allowed HTTPS site origin.");
    }
    inviteRedirectUrl = new URL("/login.html?invite=1", appUrl).toString();
  } catch (error) {
    console.error("APP_BASE_URL must be the root URL of an allowed site origin:", error);
    return respond({ error: "Staff invitations are not configured." }, 500, requestOrigin);
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return respond({ error: "Sign in as an administrator to invite staff." }, 401, requestOrigin);
  }

  try {
    const callerClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: userData, error: userError } = await callerClient.auth.getUser();
    if (userError || !userData.user) {
      return respond({ error: "Your session is invalid. Sign in again." }, 401, requestOrigin);
    }

    const { data: callerProfile, error: profileError } = await callerClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (callerProfile?.role !== "admin") {
      return respond({ error: "Only an administrator can invite staff." }, 403, requestOrigin);
    }

    let payload: { email?: unknown; role?: unknown };
    try {
      payload = await request.json();
    } catch {
      return respond({ error: "A valid email address and access level are required." }, 400, requestOrigin);
    }

    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const role = payload.role;
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      (role !== "admin" && role !== "editor")
    ) {
      return respond({ error: "Enter a valid email address and select Admin or Editor." }, 400, requestOrigin);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: invitation, error: inviteError } = await adminClient.auth.admin
      .inviteUserByEmail(email, { redirectTo: inviteRedirectUrl });
    if (inviteError) {
      console.error("Supabase could not send a staff invitation:", inviteError);
      return respond(
        { error: "The invitation could not be created. Check whether this email already has an account." },
        400,
        requestOrigin,
      );
    }
    if (!invitation.user) {
      throw new Error("Supabase returned no user for the staff invitation.");
    }

    const { error: insertError } = await adminClient.from("profiles").insert({
      id: invitation.user.id,
      role,
    });
    if (insertError) {
      const { error: cleanupError } = await adminClient.auth.admin.deleteUser(invitation.user.id);
      if (cleanupError) {
        console.error("Could not remove the invited user after profile creation failed:", cleanupError);
      }
      throw insertError;
    }

    return respond({ success: true }, 200, requestOrigin);
  } catch (error) {
    console.error("Staff invitation request failed:", error);
    return respond({ error: "The invitation could not be sent. Please try again." }, 500, requestOrigin);
  }
});
