frappe.ui.form.on("Sales Order", {
  refresh(frm) {
    if (!frm.doc.customer) return;
    frappe.call({
      method: "credit_control.api.get_credit_position",
      args: { customer: frm.doc.customer },
      callback(r) {
        if (!r.message) return;
        const d = r.message;
        const limit = flt(d.credit_limit || d.limit || 0);
        const outstanding = flt(d.outstanding || 0);
        const openOrders = flt(d.open_sales_orders || d.open_orders || 0);
        const currentOrder = frm.doc.docstatus === 0 ? flt(frm.doc.grand_total || 0) : 0;
        const projected = outstanding + openOrders + currentOrder;
        const headroom = limit - projected;
        const pct = limit > 0 ? Math.min(100, Math.round((projected / limit) * 100)) : (projected > 0 ? 100 : 0);
        const barColor = headroom < 0 ? "#dc2626" : (pct >= 80 ? "#d97706" : "#16a34a");

        const renderRatingPill = (rating) => {
          const val = rating || "No payment history";
          const cls = val === "Good" ? "cc-pill-good" : (val === "Watch" ? "cc-pill-watch" : (val === "Poor" ? "cc-pill-poor" : "cc-pill-neutral"));
          return `<span class="cc-pill ${cls}">${frappe.utils.escape_html(val)}</span>`;
        };

        const lt = d.lifetime_metrics || d.lifetime || {};
        const l6 = d.recent_metrics || d.last_6 || {};
        const showScorecard = frappe.user.has_role("Credit Approver") || frappe.user.has_role("System Manager");

        const scorecardHtml = showScorecard ? `
          <div class="cc-score-grid">
            <div class="cc-score-col">
              <h5><span>Lifetime Payment History</span> ${renderRatingPill(d.lifetime_rating || d.payment_rating)}</h5>
              <div class="cc-score-line"><span>Avg Days to Pay</span><strong>${lt.avg_days_to_pay ?? "—"}</strong></div>
              <div class="cc-score-line"><span>Avg Delay Past Due</span><strong>${lt.avg_delay_days ?? "—"}</strong></div>
              <div class="cc-score-line"><span>Paid On Time</span><strong>${lt.on_time_pct != null ? lt.on_time_pct + "%" : "—"}</strong></div>
              <div class="cc-score-line"><span>Overdue Invoices</span><strong>${lt.overdue_count ?? 0} (${format_currency(lt.overdue_amount || 0)})</strong></div>
            </div>
            <div class="cc-score-col">
              <h5><span>Last 6 Orders Trend</span> ${renderRatingPill(d.recent_rating || d.last_6_rating)}</h5>
              <div class="cc-score-line"><span>Avg Days to Pay</span><strong>${l6.avg_days_to_pay ?? "—"}</strong></div>
              <div class="cc-score-line"><span>Avg Delay Past Due</span><strong>${l6.avg_delay_days ?? "—"}</strong></div>
              <div class="cc-score-line"><span>Paid On Time</span><strong>${l6.on_time_pct != null ? l6.on_time_pct + "%" : "—"}</strong></div>
              <div class="cc-score-line"><span>Longest Delay</span><strong>${l6.max_delay_days ?? "—"}</strong></div>
            </div>
          </div>` : "";

        const html = `
          <div class="cc-panel">
            <div class="cc-panel-header">
              <div class="cc-panel-title">Live Credit Check & Approver Scorecard</div>
              <div style="display:flex;gap:8px;align-items:center;">
                <span class="cc-pill cc-pill-tier">${frappe.utils.escape_html(d.credit_tier || "No Credit Tier")}</span>
                ${headroom < 0 ? `<span class="cc-pill cc-pill-poor">Over Limit by ${format_currency(Math.abs(headroom))}</span>` : `<span class="cc-pill cc-pill-good">Within Limit</span>`}
              </div>
            </div>
            <div class="cc-meter-track">
              <div class="cc-meter-fill" style="width:${pct}%;background:${barColor};"></div>
            </div>
            <div class="cc-metrics-row">
              <div class="cc-metric-box"><small>Credit Limit</small><strong>${format_currency(limit)}</strong></div>
              <div class="cc-metric-box"><small>Current Exposure</small><strong>${format_currency(outstanding + openOrders)}</strong></div>
              <div class="cc-metric-box"><small>This Order</small><strong>${format_currency(currentOrder)}</strong></div>
              <div class="cc-metric-box"><small>${headroom < 0 ? "Shortfall" : "Headroom After Order"}</small><strong style="color:${headroom < 0 ? '#dc2626' : '#16a34a'}">${format_currency(Math.abs(headroom))}</strong></div>
            </div>
            ${scorecardHtml}
          </div>`;
        frm.dashboard.add_section(html);
      }
    });
  }
});
