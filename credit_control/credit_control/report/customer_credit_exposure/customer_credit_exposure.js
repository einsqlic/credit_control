frappe.query_reports["Customer Credit Exposure"] = {
  filters: [
    {
      fieldname: "company",
      label: __("Company"),
      fieldtype: "Link",
      options: "Company"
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
    }
  ],
  onload() {
    Object.keys(localStorage)
      .filter(k => k.includes("Customer Credit Exposure"))
      .forEach(k => localStorage.removeItem(k));
    if (!document.getElementById("cce-clean-grid")) {
      const style = document.createElement("style");
      style.id = "cce-clean-grid";
      style.textContent = `
        .dt-cell--col-7 .dt-cell__content { text-align: center !important; }
      `;
      document.head.appendChild(style);
    }
  },
  formatter(value, row, column, data, default_formatter) {
    value = default_formatter(value, row, column, data);
    if (!data) return value;
    if (cint(data.is_over_limit) === 1 || flt(data.headroom) < 0) {
      return `<span style="color:#dc2626;font-weight:700;">${value}</span>`;
    }
    return value;
  }
};
