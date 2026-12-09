import { getSupabase } from "./supabase-client.js";
import { escapeHtml } from "./utils.js";

const form = document.querySelector("#login-form");
const alertBox = document.querySelector("#login-alert");
const submitButton = document.querySelector("#login-submit");
const password = document.querySelector("#password");
const passwordToggle = document.querySelector("#password-toggle");
const inviteSetup = document.querySelector("#invite-setup");
const inviteForm = document.querySelector("#invite-password-form");
const inviteSubmit = document.querySelector("#invite-submit");
const inviteMode = new URLSearchParams(window.location.search).get("invite") === "1";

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
      if (inviteMode) {
        document.querySelector("#login-form").hidden = true;
        inviteSetup.hidden = false;
        document.querySelector("#invite-title").textContent = "Invitation link unavailable";
        document.querySelector("#invite-message").textContent =
          "This invitation link may have expired or already been used. Ask an administrator to send a new invitation.";
        inviteForm.hidden = true;
      }
      return;
    }

    if (inviteMode) {
      document.querySelector("#login-form").hidden = true;
      inviteSetup.hidden = false;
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
    }
  } catch (error) {
    console.error("Existing session could not be checked:", error);
    if (inviteMode) {
      showAlert("The invitation could not be verified. Ask an administrator to send a new invitation.");
    }
  }
}

inviteForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!inviteForm.checkValidity()) {
    inviteForm.reportValidity();
    return;
  }

  const formData = new FormData(inviteForm);
  const passwordValue = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirm_password") || "");
  if (passwordValue !== confirmPassword) {
    showAlert("The passwords do not match.");
    return;
  }

  inviteSubmit.disabled = true;
  inviteSubmit.textContent = "Setting password…";
  alertBox.innerHTML = "";

  try {
    const supabase = await getSupabase();
    const { error } = await supabase.auth.updateUser({ password: passwordValue });
    if (error) throw error;

    showAlert("Password set. Opening the staff workspace…", "success");
    window.setTimeout(() => window.location.replace("admin.html"), 700);
  } catch (error) {
    console.error("Invitation password setup failed:", error);
    showAlert("Your password could not be set. Reopen the invitation link or ask an administrator for help.");
  } finally {
    inviteSubmit.disabled = false;
    inviteSubmit.textContent = "Set password";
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
      showAlert("This account does not have staff access.");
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
