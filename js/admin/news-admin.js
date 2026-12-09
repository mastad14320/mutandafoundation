import { initCrudModule } from "./crud-module.js";

export async function initNewsAdmin() {
  await initCrudModule({
    container: "#panel-news",
    table: "news_posts",
    title: "News & Updates",
    description: "Write and publish Foundation news.",
    itemLabel: "news post",
    itemLabelPlural: "news posts",
    primaryLabel: "Headline",
    primaryField: "title",
    secondaryField: "summary",
    orderBy: "published_at",
    publicationTimestamp: true,
    tableColumns: [
      { label: "Published date", field: "published_at", format: (value) => value ? new Date(value).toLocaleDateString("en-UG") : "" },
    ],
    slugSource: "title",
    fields: [
      { name: "title", label: "Headline", required: true, wide: true },
      { name: "summary", label: "Summary", type: "textarea", required: true, wide: true },
      { name: "body", label: "Article body", type: "textarea", required: true, wide: true },
      { name: "cover_asset_id", label: "Cover photo", asset: true, kind: "image", wide: true },
    ],
  });
}
