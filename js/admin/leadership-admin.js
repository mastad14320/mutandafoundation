import { initCrudModule } from "./crud-module.js";

export async function initLeadershipAdmin() {
  await initCrudModule({
    container: "#panel-leadership",
    table: "leadership",
    title: "Leadership & Governance",
    description: "Add and manage Foundation leaders.",
    itemLabel: "person",
    itemLabelPlural: "people",
    primaryLabel: "Name",
    primaryField: "name",
    secondaryField: "title",
    orderBy: "display_order",
    tableColumns: [
      { label: "Category", field: "category", format: (value) => value ? value[0].toUpperCase() + value.slice(1) : "" },
      { label: "Order", field: "display_order" },
    ],
    fields: [
      { name: "name", label: "Full name", required: true, wide: true },
      { name: "title", label: "Role or title", required: true },
      { name: "category", label: "Category", required: true, options: [
        { value: "founder", label: "Founder" },
        { value: "board", label: "Board of Directors" },
        { value: "executive", label: "Executive" },
        { value: "governance", label: "Governance & Oversight" },
      ] },
      { name: "display_order", label: "Display order", type: "number", default: 0 },
      { name: "biography", label: "Biography", type: "textarea", wide: true },
      { name: "image_asset_id", label: "Portrait", asset: true, kind: "image", wide: true },
    ],
  });
}
