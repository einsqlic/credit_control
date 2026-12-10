frappe.query_reports["Customer Credit Exposure"] = {
  filters: [
    {
      fieldname: "company",
      label: __("Company"),
      fieldtype: "Link",
      options: "Company",
      default: frappe.defaults.get_user_default("Company"),
      reqd: 1
    },
    {
      fieldname: "territory",
      label: __("Territory"),
      fieldtype: "Link",
      options: "Territory"
    },
    {
      fieldname: "credit_tier",
      label: __("Credit Tier"),
      fieldtype: "Link",
      options: "Credit Tier"
    },
    {
      fieldname: "over_limit_only",
      label: __("Over-Limit Customers Only"),
      fieldtype: "Check",
      default: 0
    }
  ],

  onload(report) {
    report.page.add_inner_button(__("Refresh Exposure"), () => report.refresh());
  },

  after_datatable_render(datatable) {
    const report = frappe.query_report;
    if (!report || !report.data) return;
    let rows = report.data;

    // Filter over-limit if toggled
    if (report.get_filter_value("over_limit_only")) {
      rows = rows.filter(r => flt(r.available_headroom) < 0);
    }

    let totalLimit = 0, totalExposure = 0, overLimitCount = 0, totalOverdue = 0;
    rows.forEach(r => {
      const lim = flt(r.credit_limit);
      const out = flt(r.outstanding);
      const openSo = flt(r.open_sales_orders);
      totalLimit += lim;
      totalExposure += (out + openSo);
      if (flt(r.available_headroom) < 0) overLimitCount += 1;
      if (flt(r.oldest_overdue_days) > 0) totalOverdue += out;
    });

    report.page.main.find(".cc-report-kpis").remove();
    const kpiHtml = `
      <div class="cc-kpi-grid cc-report-kpis">
        <div class="cc-kpi-card">
          <div class="cc-kpi-label">Total Assigned Credit Limit</div>
          <div class="cc-kpi-value">${format_currency(totalLimit)}</div>
          <div class="cc-kpi-sub">${rows.length} customer accounts</div>
        </div>
        <div class="cc-kpi-card warning">
          <div class="cc-kpi-label">Active Credit Exposure</div>
          <div class="cc-kpi-value">${format_currency(totalExposure)}</div>
          <div class="cc-kpi-sub">Unpaid Invoices + Open Orders</div>
        </div>
        <div class="cc-kpi-card danger">
          <div class="cc-kpi-label">Over-Limit Accounts</div>
          <div class="cc-kpi-value" style="color:${overLimitCount > 0 ? '#dc2626' : '#0f172a'}">${overLimitCount}</div>
          <div class="cc-kpi-sub">Exceeding assigned tier limit</div>
        </div>
        <div class="cc-kpi-card success">
          <div class="cc-kpi-label">Total Overdue Receivables</div>
          <div class="cc-kpi-value">${format_currency(totalOverdue)}</div>
          <div class="cc-kpi-sub">Past due date invoices</div>
        </div>
      </div>`;
    report.page.main.find(".report-wrapper").before(kpiHtml);
  },

  formatter(value, row, column, data, default_formatter) {
    value = default_formatter(value, row, column, data);
    if (!data) return value;

    const isOverLimit = flt(data.available_headroom) < 0;

    if (column.fieldname === "credit_tier") {
      return data.credit_tier
        ? `<span class="cc-pill cc-pill-tier">${frappe.utils.escape_html(data.credit_tier)}</span>`
        : `<span class="cc-pill cc-pill-neutral">No Tier (₹0)</span>`;
    }

    if (column.fieldname === "payment_rating" || column.fieldname === "lifetime_payment_rating") {
      const raw = (data[column.fieldname] || "No payment history").trim();
      const cls = raw === "Good" ? "cc-pill-good" : (raw === "Watch" ? "cc-pill-watch" : (raw === "Poor" ? "cc-pill-poor" : "cc-pill-neutral"));
      return `<span class="cc-pill ${cls}">${frappe.utils.escape_html(raw)}</span>`;
    }

    if (column.fieldname === "oldest_overdue_days") {
      const days = cint(data.oldest_overdue_days);
      if (days > 15) return `<span class="cc-pill cc-pill-poor">${days} days</span>`;
      if (days > 0) return `<span class="cc-pill cc-pill-watch">${days} days</span>`;
      return `<span style="color:#64748b;">0</span>`;
    }

    if (isOverLimit) {
      return `<span style="color:#dc2626;font-weight:700;">${value}</span>`;
    }

    return value;
  }
};
