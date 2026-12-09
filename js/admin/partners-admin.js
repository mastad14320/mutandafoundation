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
    ],
    fields: [
      { name: "name", label: "Organisation name", required: true, wide: true },
      { name: "partner_type", label: "Type", required: true, options: [
        { value: "partner", label: "Partner" },
        { value: "donor", label: "Donor" },
        { value: "sponsor", label: "Sponsor" },
      ] },
      { name: "website_url", label: "Website link", type: "url", help: "Include https:// for an external website." },
      { name: "description", label: "Short description", type: "textarea", wide: true },
      { name: "logo_asset_id", label: "Organisation logo", asset: true, kind: "image", wide: true },
    ],
  });
}
