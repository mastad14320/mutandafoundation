import { initCrudModule } from "./crud-module.js";

export async function initPartnersAdmin() {
  await initCrudModule({
    container: "#panel-partners",
    table: "partnerships",
    title: "Partnerships & Donors",
    description: "Manage only verified organisations.",
    itemLabel: "organisation",
    itemLabelPlural: "organisations",
    primaryLabel: "Organisation",
    primaryField: "name",
    secondaryField: "description",
    orderBy: "display_order",
    tableColumns: [
      { label: "Type", field: "partner_type", format: (value) => value ? value[0].toUpperCase() + value.slice(1) : "" },
      { label: "Order", field: "display_order" },
    ],
    fields: [
      { name: "name", label: "Organisation name", required: true, wide: true },
      { name: "partner_type", label: "Type", required: true, options: [
        { value: "partner", label: "Partner" },
        { value: "donor", label: "Donor" },
        { value: "sponsor", label: "Sponsor" },
      ] },
      { name: "display_order", label: "Display order", type: "number", default: 0 },
      { name: "website_url", label: "Website link", type: "url", help: "Include https:// for an external website." },
      { name: "description", label: "Short description", type: "textarea", wide: true },
      { name: "logo_asset_id", label: "Organisation logo", asset: true, kind: "image", wide: true },
    ],
  });
}
