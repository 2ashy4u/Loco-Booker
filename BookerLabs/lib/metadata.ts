import type { Metadata } from "next";
import type { WpPage } from "./content";

export function pageMetadata(page: WpPage): Metadata {
  const og = page.og;
  return {
    title: { absolute: page.title },
    description: page.description,
    robots: page.robots,
    alternates: page.canonical ? { canonical: page.canonical } : undefined,
    openGraph: {
      locale: og.locale,
      type: og.type === "article" ? "article" : "website",
      title: og.title,
      description: og.description,
      url: og.url,
      siteName: og.site_name,
      images: og.image
        ? [{ url: og.image, width: Number(og["image:width"]) || undefined, height: Number(og["image:height"]) || undefined }]
        : undefined,
    },
    twitter: { card: (page.twitter.card as "summary_large_image") || "summary_large_image" },
  };
}
