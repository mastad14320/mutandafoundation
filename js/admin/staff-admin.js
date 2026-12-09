export async function initStaffAdmin(supabase) {
  const container = document.querySelector("#staff-management");
  if (!container) return;

  container.innerHTML = `
    <section class="admin-module staff-management">
      <div class="module-toolbar">
        <div>
          <h2>Invite a staff member</h2>
          <p>Send a secure email invitation. The recipient will choose their own password.</p>
        </div>
      </div>
      <form id="staff-invite-form" class="record-form staff-invite-form">
        <div class="admin-field admin-field--wide">
          <label for="staff-email">Staff email address</label>
          <input id="staff-email" name="email" type="email" autocomplete="email" maxlength="254" required>
        </div>
        <div class="admin-field admin-field--wide">
          <label for="staff-role">Access level</label>
          <select id="staff-role" name="role" required>
            <option value="editor">Editor — manage website content</option>
            <option value="admin">Admin — manage content and invite staff</option>
          </select>
        </div>
        <p class="staff-invite-note">The invitation link lets the recipient set a password. Public sign-up remains disabled.</p>
        <div class="record-form-actions">
          <button id="staff-invite-submit" class="admin-button admin-button--primary" type="submit">Send invitation</button>
        </div>
        <p id="staff-invite-status" class="staff-invite-status" role="status" aria-live="polite"></p>
      </form>
    </section>
  `;

  const form = container.querySelector("#staff-invite-form");
  const submitButton = container.querySelector("#staff-invite-submit");
  const status = container.querySelector("#staff-invite-status");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const role = String(formData.get("role") || "");
    submitButton.disabled = true;
    submitButton.textContent = "Sending invitation…";
    status.textContent = "";

    try {
      const { data, error } = await supabase.functions.invoke("invite-staff", {
        body: { email, role },
      });
      if (error) {
        const response = error.context instanceof Response
          ? await error.context.clone().json()
          : null;
        throw new Error(response?.error || error.message);
      }
      if (data?.error) throw new Error(data.error);

      status.textContent = `Invitation sent to ${email}. They can use the emailed link to set their password.`;
      window.showAdminToast("Staff invitation sent.");
      form.reset();
    } catch (error) {
      console.error("Staff invitation failed:", error);
      status.textContent = error.message || "The invitation could not be sent. Please try again.";
      window.showAdminToast(status.textContent, "error");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Send invitation";
    }
  });
}
