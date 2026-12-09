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
    return respond({ error: "Staff management is not configured." }, 500, "null");
  }
  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    return respond({ error: "This website is not allowed to manage staff." }, 403, "null");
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
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("One or more required manage-staff settings are missing.");
    return respond({ error: "Staff management is not configured." }, 500, requestOrigin);
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return respond({ error: "Sign in as an administrator to manage accounts." }, 401, requestOrigin);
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
      return respond({ error: "Only an administrator can manage account roles." }, 403, requestOrigin);
    }

    let payload: { action?: unknown; page?: unknown; userId?: unknown; role?: unknown };
    try {
      payload = await request.json();
    } catch {
      return respond({ error: "A valid staff-management request is required." }, 400, requestOrigin);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    if (payload.action === "list") {
      const page = Number(payload.page ?? 1);
      if (!Number.isInteger(page) || page < 1 || page > 10000) {
        return respond({ error: "The account page number is invalid." }, 400, requestOrigin);
      }

      const perPage = 50;
      const { data: authData, error: listError } = await adminClient.auth.admin.listUsers({
        page,
        perPage,
      });
      if (listError) throw listError;

      const authUsers = authData.users;
      if (authUsers.length) {
        const { error: profilesError } = await adminClient.from("profiles").upsert(
          authUsers.map((user) => ({
            id: user.id,
            role: "user",
            display_name: String(user.user_metadata?.display_name || "").trim() || null,
          })),
          { onConflict: "id", ignoreDuplicates: true },
        );
        if (profilesError) throw profilesError;
      }

      const userIds = authUsers.map((user) => user.id);
      const { data: profiles, error: profilesError } = userIds.length
        ? await adminClient.from("profiles")
          .select("id,role,display_name")
          .in("id", userIds)
        : { data: [], error: null };
      if (profilesError) throw profilesError;

      const profileById = new Map();
      for (const profile of profiles || []) profileById.set(profile.id, profile);
      return respond({
        users: authUsers.map((user) => {
          const profile = profileById.get(user.id);
          return {
            id: user.id,
            email: user.email || "",
            display_name: profile?.display_name || user.user_metadata?.display_name || "",
            role: profile?.role || "user",
            confirmed: Boolean(user.email_confirmed_at),
          };
        }),
        hasMore: authUsers.length === perPage,
      }, 200, requestOrigin);
    }

    if (payload.action === "set-role") {
      const userId = typeof payload.userId === "string" ? payload.userId : "";
      const role = payload.role;
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) ||
        (role !== "user" && role !== "admin" && role !== "editor")) {
        return respond({ error: "Select a valid account and role." }, 400, requestOrigin);
      }

      if (userId === userData.user.id && role !== "admin") {
        return respond({ error: "You cannot remove your own administrator access." }, 409, requestOrigin);
      }

      const { error: updateError } = await adminClient.rpc("set_profile_role", {
        target_profile_id: userId,
        target_role: role,
      });
      if (updateError) {
        if (updateError.code === "P0001" || updateError.code === "P0002") {
          return respond({
            error: updateError.message,
          }, updateError.code === "P0002" ? 404 : 409, requestOrigin);
        }
        throw updateError;
      }

      return respond({ success: true }, 200, requestOrigin);
    }

    return respond({ error: "Unknown staff-management action." }, 400, requestOrigin);
  } catch (error) {
    console.error("Staff-management request failed:", error);
    return respond({ error: "Account management failed. Please try again." }, 500, requestOrigin);
  }
});
