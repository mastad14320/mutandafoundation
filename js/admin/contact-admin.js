import { getSupabase } from "../supabase-client.js";
import { escapeHtml, safeUrl } from "../utils.js";

const defaultContact = {
  phone: "0709458391",
  email: "",
  notificationEmail: "",
  officeAddress: "To be confirmed",
  facebookUrl: "",
  instagramUrl: "",
  linkedinUrl: "",
  xUrl: "",
};

export async function initContactAdmin() {
  const container = document.querySelector("#contact-settings");
  if (!container) return;
  const supabase = await getSupabase();

  container.innerHTML = `
    <div class="admin-module">
      <div class="module-toolbar">
        <div><h2>Contact Information</h2><p>Update the details shown publicly and the address that receives enquiries.</p></div>
      </div>
      <form class="record-form" id="contact-settings-form" novalidate>
        <div class="admin-field"><label for="contact-phone">Telephone</label><input id="contact-phone" name="phone" type="tel" maxlength="40"></div>
        <div class="admin-field"><label for="contact-email">Public email</label><input id="contact-email" name="email" type="email" maxlength="254"></div>
        <div class="admin-field"><label for="contact-notification-email">Enquiry delivery email</label><input id="contact-notification-email" name="notificationEmail" type="email" maxlength="254"><small>Sent with each enquiry to your configured email notification hook.</small></div>
        <div class="admin-field admin-field--wide"><label for="contact-address">Office location</label><textarea id="contact-address" name="officeAddress" maxlength="500"></textarea></div>
        <div class="admin-field"><label for="contact-facebook">Facebook URL</label><input id="contact-facebook" name="facebookUrl" type="url" maxlength="500"></div>
        <div class="admin-field"><label for="contact-instagram">Instagram URL</label><input id="contact-instagram" name="instagramUrl" type="url" maxlength="500"></div>
        <div class="admin-field"><label for="contact-linkedin">LinkedIn URL</label><input id="contact-linkedin" name="linkedinUrl" type="url" maxlength="500"></div>
        <div class="admin-field"><label for="contact-x">X URL</label><input id="contact-x" name="xUrl" type="url" maxlength="500"></div>
        <div class="record-form-actions"><button class="admin-button admin-button--primary" type="submit">Save contact information</button></div>
      </form>
    </div>
  `;

  const form = container.querySelector("#contact-settings-form");

  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "contact_settings")
      .maybeSingle();
    if (error) throw error;
    const value = { ...defaultContact, ...(data?.value || {}) };
    for (const name of Object.keys(defaultContact)) {
      if (form.elements[name]) form.elements[name].value = value[name] || "";
    }
  } catch (error) {
    container.querySelector(".admin-module").insertAdjacentHTML("beforeend",
      `<div class="error-state" role="alert"><p>${escapeHtml(error.message)}</p></div>`);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const value = {
      phone: String(data.get("phone") || "").trim(),
      email: String(data.get("email") || "").trim(),
      notificationEmail: String(data.get("notificationEmail") || "").trim(),
      officeAddress: String(data.get("officeAddress") || "").trim() || "To be confirmed",
      facebookUrl: safeUrl(String(data.get("facebookUrl") || "").trim(), ""),
      instagramUrl: safeUrl(String(data.get("instagramUrl") || "").trim(), ""),
      linkedinUrl: safeUrl(String(data.get("linkedinUrl") || "").trim(), ""),
      xUrl: safeUrl(String(data.get("xUrl") || "").trim(), ""),
    };

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key: "contact_settings", value }, { onConflict: "key" });
    submitButton.disabled = false;
    if (error) {
      window.showAdminToast?.(error.message, "error");
      return;
    }
    window.showAdminToast?.("Contact information saved and live on website.");
  });
}
