import { getSupabase } from "./supabase-client.js";
import { CONTACT_EMAIL_HOOK_URL } from "./config.js";
import { escapeHtml } from "./utils.js";

const form = document.querySelector("#contact-form");
const alertBox = document.querySelector("#contact-alert");
const submitButton = document.querySelector("#contact-submit");
const message = document.querySelector("#message");
const messageCount = document.querySelector("#message-count");

message?.addEventListener("input", () => {
  messageCount.textContent = String(message.value.length);
});

function showAlert(type, text) {
  alertBox.innerHTML = `<div class="alert alert--${type}" role="${type === "error" ? "alert" : "status"}">${escapeHtml(text)}</div>`;
}

function setSubmitting(submitting) {
  submitButton.disabled = submitting;
  form.setAttribute("aria-busy", String(submitting));
  submitButton.innerHTML = submitting
    ? '<span class="spinner spinner--small" aria-hidden="true"></span><span>Submitting…</span>'
    : "<span>Submit enquiry</span>";
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    showAlert("error", "Please complete the required fields and confirm the privacy notice.");
    return;
  }

  const data = new FormData(form);
  if (String(data.get("website_url") || "").trim()) {
    showAlert("success", "Thank you. Your enquiry has been received.");
    form.reset();
    messageCount.textContent = "0";
    return;
  }

  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const phone = String(data.get("phone") || "").trim();
  const subject = String(data.get("subject") || "").trim();
  const body = String(data.get("message") || "").trim();

  if (name.length < 2) {
    showAlert("error", "Please enter your full name.");
    document.querySelector("#full-name").focus();
    return;
  }
  if (body.length < 10) {
    showAlert("error", "Please provide a little more detail in your message.");
    message.focus();
    return;
  }

  setSubmitting(true);
  alertBox.innerHTML = "";
  try {
    const supabase = await getSupabase();
    const { error } = await supabase.from("contact_inquiries").insert({
      name,
      email,
      phone: phone || null,
      subject,
      message: body,
      privacy_acknowledged: true,
      status: "new",
    });
    if (error) throw error;

    if (CONTACT_EMAIL_HOOK_URL) {
      try {
        const hookResponse = await fetch(CONTACT_EMAIL_HOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, phone, subject, message: body }),
        });
        if (!hookResponse.ok) {
          throw new Error(`Email notification returned ${hookResponse.status}`);
        }
      } catch (hookError) {
        console.warn("Contact email notification could not be delivered:", hookError.message);
      }
    }

    showAlert("success", "Thank you. Your enquiry has been submitted successfully.");
    form.reset();
    messageCount.textContent = "0";
  } catch (error) {
    console.error("Contact submission failed:", error);
    showAlert("error", "Sorry, your enquiry could not be submitted. Please try again or call the Foundation.");
  } finally {
    setSubmitting(false);
  }
});
