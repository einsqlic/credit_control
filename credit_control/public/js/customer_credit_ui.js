frappe.ui.form.on("Customer", {
  refresh(frm) {
    if (frm.is_new()) return;
    frappe.call({
      method: "credit_control.api.get_credit_position",
      args: { customer: frm.doc.name },
      callback(r) {
        if (!r.message) return;
        const d = r.message;
        const limit = flt(d.credit_limit || d.limit || 0);
        const outstanding = flt(d.outstanding || 0);
        const openOrders = flt(d.open_sales_orders || d.open_orders || 0);
        const exposure = outstanding + openOrders;
        const headroom = limit - exposure;
        const pct = limit > 0 ? Math.min(100, Math.round((exposure / limit) * 100)) : (exposure > 0 ? 100 : 0);
        const barColor = headroom < 0 ? "#dc2626" : (pct >= 80 ? "#d97706" : "#16a34a");
        const rating = d.lifetime_rating || d.payment_rating || "No payment history";
        const pillCls = rating === "Good" ? "cc-pill-good" : (rating === "Watch" ? "cc-pill-watch" : (rating === "Poor" ? "cc-pill-poor" : "cc-pill-neutral"));

        const html = `
          <div class="cc-panel">
            <div class="cc-panel-header">
              <div class="cc-panel-title">Credit Exposure & Payment Health</div>
              <div style="display:flex;gap:8px;align-items:center;">
                <span class="cc-pill cc-pill-tier">${frappe.utils.escape_html(d.credit_tier || frm.doc.credit_tier || "No Credit Tier")}</span>
                <span class="cc-pill ${pillCls}">${frappe.utils.escape_html(rating)}</span>
              </div>
            </div>
            <div class="cc-meter-track">
              <div class="cc-meter-fill" style="width:${pct}%;background:${barColor};"></div>
            </div>
            <div class="cc-metrics-row">
              <div class="cc-metric-box"><small>Credit Limit</small><strong>${format_currency(limit)}</strong></div>
              <div class="cc-metric-box"><small>Unpaid Invoices</small><strong>${format_currency(outstanding)}</strong></div>
              <div class="cc-metric-box"><small>Open Sales Orders</small><strong>${format_currency(openOrders)}</strong></div>
              <div class="cc-metric-box"><small>Available Headroom</small><strong style="color:${headroom < 0 ? '#dc2626' : '#16a34a'}">${format_currency(headroom)}</strong></div>
            </div>
          </div>`;
        frm.dashboard.add_section(html);
      }
    });
  }
});
