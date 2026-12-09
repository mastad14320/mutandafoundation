import { initCrudModule } from "./crud-module.js";

export async function initProjectsAdmin() {
  await initCrudModule({
    container: "#panel-projects",
    table: "projects",
    title: "Projects & Activities",
    description: "Create and publish Foundation work.",
    itemLabel: "project or activity",
    itemLabelPlural: "projects and activities",
    primaryLabel: "Title",
    primaryField: "title",
    secondaryField: "location",
    orderBy: "published_at",
    publicationTimestamp: true,
    tableColumns: [
      { label: "Type", field: "type", format: (value) => value ? value[0].toUpperCase() + value.slice(1) : "" },
      { label: "Status", field: "status", format: (value) => value ? value[0].toUpperCase() + value.slice(1) : "" },
    ],
    slugSource: "title",
    fields: [
      { name: "title", label: "Title", required: true, wide: true },
      { name: "type", label: "Record type", required: true, options: [
        { value: "project", label: "Project" },
        { value: "activity", label: "Activity" },
      ] },
      { name: "status", label: "Status", required: true, options: [
        { value: "planned", label: "Planned" },
        { value: "ongoing", label: "Ongoing" },
        { value: "completed", label: "Completed" },
      ] },
      { name: "programme_area", label: "Programme area", options: [
        { value: "", label: "None selected" },
        { value: "Youth Empowerment", label: "Youth Empowerment" },
        { value: "Education and Skills Development", label: "Education and Skills Development" },
        { value: "Community Development", label: "Community Development" },
        { value: "Health and Social Welfare", label: "Health and Social Welfare" },
        { value: "Leadership and Entrepreneurship", label: "Leadership and Entrepreneurship" },
        { value: "Partnerships and Community Initiatives", label: "Partnerships and Community Initiatives" },
      ] },
      { name: "location", label: "Location" },
      { name: "start_date", label: "Start date", type: "date" },
      { name: "end_date", label: "End date", type: "date" },
      { name: "summary", label: "Summary", type: "textarea", required: true, wide: true },
      { name: "body", label: "Full description", type: "textarea", wide: true },
      { name: "image_asset_id", label: "Project photo", asset: true, kind: "image", wide: true },
    ],
  });
}
