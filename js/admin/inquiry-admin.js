import { escapeHtml, formatDate } from "../utils.js";

export async function initInquiryAdmin(supabase) {
  const container = document.querySelector("#inquiry-management");
  if (!container) return;

  container.innerHTML = `
    <section class="admin-module">
      <div class="module-toolbar">
        <div><h2>Enquiries</h2><p>Review enquiries submitted through the contact form.</p></div>
        <button id="inquiry-refresh" class="admin-button admin-button--ghost" type="button">Refresh</button>
      </div>
      <div id="inquiry-list" aria-live="polite"></div>
    </section>
  `;

  const list = container.querySelector("#inquiry-list");

  async function loadInquiries() {
    list.innerHTML = '<div class="loading-state" role="status"><span class="spinner" aria-hidden="true"></span><span>Loading enquiries…</span></div>';
    try {
      const { data, error } = await supabase
        .from("contact_inquiries")
        .select("id,name,email,phone,subject,message,status,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;

      if (!data?.length) {
        list.innerHTML = '<div class="empty-state"><h3>No enquiries yet</h3><p>New website enquiries will appear here.</p></div>';
        return;
      }

      list.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-table inquiry-table">
            <thead><tr><th>Sender</th><th>Subject</th><th>Received</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>${data.map((item) => `
              <tr>
                <td><div class="admin-table-title">${escapeHtml(item.name)}</div><small>${escapeHtml(item.email)}${item.phone ? ` · ${escapeHtml(item.phone)}` : ""}</small></td>
                <td>${escapeHtml(item.subject)}</td>
                <td>${escapeHtml(formatDate(item.created_at, { hour: "2-digit", minute: "2-digit" }))}</td>
                <td><span class="status-pill status-pill--${item.status === "new" ? "draft" : "published"}">${escapeHtml(item.status)}</span></td>
                <td><div class="table-actions">
                  <button class="admin-button admin-button--ghost admin-button--small" type="button" data-view-inquiry="${escapeHtml(item.id)}">View</button>
                  ${item.status !== "reviewed" ? `<button class="admin-button admin-button--primary admin-button--small" type="button" data-review-inquiry="${escapeHtml(item.id)}">Mark reviewed</button>` : ""}
                  ${item.status !== "archived" ? `<button class="admin-button admin-button--ghost admin-button--small" type="button" data-archive-inquiry="${escapeHtml(item.id)}">Archive</button>` : ""}
                </div></td>
              </tr>
            `).join("")}</tbody>
          </table>
        </div>
      `;

      list.querySelectorAll("[data-view-inquiry]").forEach((button) => {
        button.addEventListener("click", () => {
          const inquiry = data.find((item) => item.id === button.dataset.viewInquiry);
          const details = document.createElement("dialog");
          details.className = "admin-dialog";
          details.innerHTML = `
            <div class="dialog-card">
              <header class="dialog-header"><div><span class="eyebrow">${escapeHtml(inquiry.subject)}</span><h2>${escapeHtml(inquiry.name)}</h2></div></header>
              <p><strong>Email:</strong> <a href="mailto:${escapeHtml(inquiry.email)}">${escapeHtml(inquiry.email)}</a></p>
              ${inquiry.phone ? `<p><strong>Phone:</strong> ${escapeHtml(inquiry.phone)}</p>` : ""}
              <p><strong>Received:</strong> ${escapeHtml(formatDate(inquiry.created_at))}</p>
              <p style="white-space:pre-wrap">${escapeHtml(inquiry.message)}</p>
              <div class="record-form-actions"><button class="admin-button admin-button--ghost" type="button" data-close>Close</button></div>
            </div>
          `;
          document.body.append(details);
          details.querySelector("[data-close]").addEventListener("click", () => details.close());
          details.addEventListener("close", () => details.remove());
          details.showModal();
        });
      });

      for (const [attribute, status, label] of [
        ["data-review-inquiry", "reviewed", "marked as reviewed"],
        ["data-archive-inquiry", "archived", "archived"],
      ]) {
        list.querySelectorAll(`[${attribute}]`).forEach((button) => {
          button.addEventListener("click", async () => {
            button.disabled = true;
            const { error } = await supabase
              .from("contact_inquiries")
              .update({ status })
              .eq("id", button.getAttribute(attribute));
            if (error) {
              window.showAdminToast(error.message, "error");
              button.disabled = false;
              return;
            }
            window.showAdminToast(`Enquiry ${label}.`);
            await loadInquiries();
          });
        });
      }
    } catch (error) {
      list.innerHTML = `<div class="error-state" role="alert"><p>${escapeHtml(error.message)}</p><button id="inquiry-retry" class="admin-button admin-button--ghost" type="button">Try again</button></div>`;
      list.querySelector("#inquiry-retry").addEventListener("click", loadInquiries);
    }
  }

  container.querySelector("#inquiry-refresh").addEventListener("click", loadInquiries);
  await loadInquiries();
}
