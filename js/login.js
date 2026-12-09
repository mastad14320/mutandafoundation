import { getSupabase } from "./supabase-client.js";
import { escapeHtml } from "./utils.js";

const form = document.querySelector("#login-form");
const alertBox = document.querySelector("#login-alert");
const submitButton = document.querySelector("#login-submit");
const signupForm = document.querySelector("#signup-form");
const signupSubmit = document.querySelector("#signup-submit");
const password = document.querySelector("#password");
const passwordToggle = document.querySelector("#password-toggle");

function showAlert(message, type = "error") {
  alertBox.className = `login-alert login-alert--${type}`;
  alertBox.innerHTML = `<p role="${type === "error" ? "alert" : "status"}">${escapeHtml(message)}</p>`;
}

passwordToggle?.addEventListener("click", () => {
  const showing = password.type === "text";
  password.type = showing ? "password" : "text";
  passwordToggle.textContent = showing ? "Show" : "Hide";
  passwordToggle.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  passwordToggle.setAttribute("aria-pressed", String(!showing));
});

async function checkExistingSession() {
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!data?.session) {
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.session.user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    if (profile && ["admin", "editor"].includes(profile.role)) {
      window.location.replace("admin.html");
    } else if (profile?.role === "user") {
      await supabase.auth.signOut();
      showAlert("Your account is registered and waiting for the chief administrator to grant staff access.", "success");
    }
  } catch (error) {
    console.error("Existing session could not be checked:", error);
  }
}

signupForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!signupForm.checkValidity()) {
    signupForm.reportValidity();
    return;
  }

  const formData = new FormData(signupForm);
  const displayName = String(formData.get("display_name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const passwordValue = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirm_password") || "");
  if (passwordValue !== confirmPassword) {
    showAlert("The passwords do not match.");
    return;
  }

  signupSubmit.disabled = true;
  signupSubmit.textContent = "Creating account…";
  alertBox.innerHTML = "";

  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: passwordValue,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${window.location.origin}/login.html`,
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error("No account was returned from sign-up.");

    signupForm.reset();
    showAlert(
      data.session
        ? "Account created. It starts as User; the chief administrator must grant staff access before you can sign in to the workspace."
        : "Account created. Check your email to confirm the address. The chief administrator can then grant staff access.",
      "success",
    );
  } catch (error) {
    console.error("Account registration failed:", error);
    showAlert(error.message || "Account registration failed. Check your details and try again.");
  } finally {
    signupSubmit.disabled = false;
    signupSubmit.textContent = "Create account";
  }
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    showAlert("Please enter a valid email address and password.");
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Signing in…";
  alertBox.innerHTML = "";

  try {
    const supabase = await getSupabase();
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const passwordValue = String(data.get("password") || "");
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password: passwordValue,
    });
    if (error) throw error;

    const userId = authData.user?.id;
    if (!userId) throw new Error("No authenticated user was returned.");

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    if (profileError) throw profileError;

    if (!profile || !["admin", "editor"].includes(profile.role)) {
      await supabase.auth.signOut();
      showAlert(profile?.role === "user"
        ? "Your account is waiting for the chief administrator to grant staff access."
        : "This account does not have staff access.");
      return;
    }

    showAlert("Sign-in successful. Opening the workspace…", "success");
    window.location.assign("admin.html");
  } catch (error) {
    console.error("Sign-in failed:", error);
    const message = /invalid login/i.test(error.message || "")
      ? "The email or password is incorrect."
      : "Sign-in is unavailable. Check the connection and try again.";
    showAlert(message);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Sign in";
  }
});

checkExistingSession();
