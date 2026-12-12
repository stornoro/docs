import type { MetadataRoute } from "next";
import { getAllSlugs } from "@/lib/content";

// Every docs page, so search engines and AI crawlers find pages they would otherwise reach only
// through links. Generated at build time from the content folder.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://docs.storno.ro";
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...getAllSlugs().map((slug) => ({
      url: `${base}/${slug.join("/")}`,
      changeFrequency: "weekly" as const,
      priority: slug[0] === "getting-started" || slug[0] === "concepts" ? 0.8 : 0.6,
    })),
  ];
}
