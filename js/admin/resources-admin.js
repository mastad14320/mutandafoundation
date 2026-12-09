import { initCrudModule } from "./crud-module.js";

export async function initResourcesAdmin() {
  await initCrudModule({
    container: "#panel-resources",
    table: "resources",
    title: "Reports & Publications",
    description: "Upload and publish PDFs and reports.",
    itemLabel: "publication",
    itemLabelPlural: "publications",
    primaryLabel: "Title",
    primaryField: "title",
    secondaryField: "description",
    orderBy: "publication_date",
    publicationTimestamp: true,
    tableColumns: [
      { label: "Category", field: "category" },
      { label: "Publication date", field: "publication_date" },
    ],
    slugSource: "title",
    fields: [
      { name: "title", label: "Title", required: true, wide: true },
      { name: "category", label: "Category", required: true, options: [
        { value: "Annual Report", label: "Annual Report" },
        { value: "Strategic Plan", label: "Strategic Plan" },
        { value: "Policy", label: "Policy" },
        { value: "Publication", label: "Publication" },
      ] },
      { name: "publication_date", label: "Publication date", type: "date" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "document_asset_id", label: "PDF document", asset: true, kind: "document", required: true, wide: true },
      { name: "cover_asset_id", label: "Optional cover image", asset: true, kind: "image", wide: true },
    ],
  });
}
