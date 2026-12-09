import { getSupabase } from "./supabase-client.js";
import { CONTACT_EMAIL_HOOK_URL } from "./config.js";
import { escapeHtml, safeUrl } from "./utils.js";

const form = document.querySelector("#contact-form");
const alertBox = document.querySelector("#contact-alert");
const submitButton = document.querySelector("#contact-submit");
const message = document.querySelector("#message");
const messageCount = document.querySelector("#message-count");

async function loadContactInformation() {
  const container = document.querySelector("#contact-information");
  if (!container) return null;
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "contact_settings")
      .maybeSingle();
    if (error) throw error;
    const value = data?.value || {};
    const phone = String(value.phone || "").trim();
    const email = String(value.email || "").trim();
    const office = String(value.officeAddress || "").trim() || "To be confirmed";
    const socialLinks = [
      ["Facebook", value.facebookUrl],
      ["Instagram", value.instagramUrl],
      ["LinkedIn", value.linkedinUrl],
      ["X", value.xUrl],
    ].filter(([, url]) => String(url || "").trim());
    container.innerHTML = `
      <h2>Contact information</h2>
      ${phone ? `<p><strong>Telephone:</strong> <a href="tel:${escapeHtml(phone.replace(/[^+\d]/g, ""))}">${escapeHtml(phone)}</a></p>` : ""}
      ${email ? `<p><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>` : "<p><strong>Email:</strong> To be confirmed</p>"}
      <p><strong>Office location:</strong> ${escapeHtml(office)}</p>
      ${socialLinks.length ? `<p><strong>Social:</strong> ${socialLinks.map(([label, url]) => `<a href="${escapeHtml(safeUrl(url, "#"))}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`).join(" · ")}</p>` : ""}
    `;
    return value;
  } catch (error) {
    console.warn("Contact information could not be loaded:", error.message);
    container.innerHTML = "<h2>Contact information</h2><p>Telephone and office details are currently unavailable.</p>";
    return null;
  }
}

let contactSettings = null;
loadContactInformation().then((value) => {
  contactSettings = value;
});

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
      delivery_email: String(contactSettings?.notificationEmail || contactSettings?.email || "").trim() || null,
    });
    if (error) throw error;

    if (CONTACT_EMAIL_HOOK_URL) {
      try {
        const hookResponse = await fetch(CONTACT_EMAIL_HOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            email,
            phone,
            subject,
            message: body,
            recipientEmail: contactSettings?.notificationEmail || contactSettings?.email || "",
          }),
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
