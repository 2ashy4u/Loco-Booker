import type { Metadata } from "next";
import SiteShell from "@/components/SiteShell";
import page from "@/content/404.json";
import type { WpPage } from "@/lib/content";

export const metadata: Metadata = { title: { absolute: page.title }, robots: "noindex" };

export default function NotFound() {
  return <SiteShell page={page as WpPage} />;
}
