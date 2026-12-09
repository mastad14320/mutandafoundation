import { escapeHtml } from "../utils.js";

export async function initStaffAdmin(supabase) {
  const container = document.querySelector("#staff-management");
  if (!container) return;

  container.innerHTML = `
    <section class="admin-module staff-management">
      <div class="module-toolbar">
        <div>
          <h2>Manage accounts</h2>
          <p>New accounts start as User. Change a role to Editor or Admin to grant staff access.</p>
        </div>
        <button id="staff-refresh" class="admin-button admin-button--ghost" type="button">Refresh</button>
      </div>
      <div id="staff-account-list" aria-live="polite"></div>
    </section>
  `;

  const list = container.querySelector("#staff-account-list");
  let currentPage = 1;

  async function invokeStaffApi(body) {
    const { data, error } = await supabase.functions.invoke("manage-staff", { body });
    if (error) {
      const response = error.context instanceof Response
        ? await error.context.clone().json()
        : null;
      throw new Error(response?.error || error.message);
    }
    if (data?.error) throw new Error(data.error);
    return data;
  }

  async function loadUsers(page = 1) {
    currentPage = page;
    list.innerHTML = '<div class="loading-state" role="status"><span class="spinner" aria-hidden="true"></span><span>Loading accounts…</span></div>';

    try {
      const pageSize = 50;
      const start = (page - 1) * pageSize;
      const { data: users, count, error } = await supabase
        .from("profiles")
        .select("id,email,display_name,role,created_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(start, start + pageSize - 1);
      if (error) throw error;

      if (!users?.length && page === 1) {
        list.innerHTML = '<div class="empty-state"><h3>No accounts yet</h3><p>Registered accounts will appear here.</p></div>';
        return;
      }

      const rows = (users || []).map((user) => `
        <tr>
          <td class="admin-table-title">${escapeHtml(user.display_name || "—")}</td>
          <td>${escapeHtml(user.email || "Email unavailable")}</td>
          <td>
            <label class="visually-hidden" for="staff-role-${escapeHtml(user.id)}">Role for ${escapeHtml(user.email || "account")}</label>
            <select id="staff-role-${escapeHtml(user.id)}" data-staff-role="${escapeHtml(user.id)}">
              <option value="user" ${user.role === "user" ? "selected" : ""}>User</option>
              <option value="editor" ${user.role === "editor" ? "selected" : ""}>Editor</option>
              <option value="admin" ${user.role === "admin" ? "selected" : ""}>Admin</option>
            </select>
          </td>
          <td><button class="admin-button admin-button--ghost admin-button--small" type="button" data-save-role="${escapeHtml(user.id)}">Save role</button></td>
        </tr>
      `).join("");

      list.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-table staff-account-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Action</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <nav class="staff-pagination" aria-label="Account pages">
          <button class="admin-button admin-button--ghost" type="button" data-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>Previous</button>
          <span>Page ${page}</span>
          <button class="admin-button admin-button--ghost" type="button" data-page="${page + 1}" ${page * pageSize >= (count || 0) ? "disabled" : ""}>Next</button>
        </nav>
      `;

      list.querySelectorAll("[data-save-role]").forEach((button) => {
        button.addEventListener("click", async () => {
          const userId = button.dataset.saveRole;
          const roleSelect = button.closest("tr").querySelector("[data-staff-role]");
          button.disabled = true;
          button.textContent = "Saving…";

          try {
            await invokeStaffApi({ action: "set-role", userId, role: roleSelect.value });
            window.showAdminToast("Account role updated.");
            await loadUsers(currentPage);
          } catch (error) {
            console.error("Account role update failed:", error);
            window.showAdminToast(error.message || "The account role could not be updated.", "error");
            button.disabled = false;
            button.textContent = "Save role";
          }
        });
      });

      list.querySelectorAll("[data-page]").forEach((button) => {
        button.addEventListener("click", () => loadUsers(Number(button.dataset.page)));
      });
    } catch (error) {
      console.error("Staff accounts could not be loaded:", error);
      list.innerHTML = `<div class="error-state" role="alert"><p>${escapeHtml(error.message || "Accounts could not be loaded.")}</p><button id="staff-retry" class="admin-button admin-button--ghost" type="button">Try again</button></div>`;
      list.querySelector("#staff-retry").addEventListener("click", () => loadUsers(currentPage));
    }
  }

  container.querySelector("#staff-refresh").addEventListener("click", () => loadUsers(currentPage));
  await loadUsers();
}
