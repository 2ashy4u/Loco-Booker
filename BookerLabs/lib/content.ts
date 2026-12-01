import fs from "node:fs";
import path from "node:path";
import site from "@/content/site.json";

export type MenuItem = {
  id: string;
  className: string;
  title: string;
  href: string;
  children?: MenuItem[];
};

export type WpPage = {
  path: string;
  title: string;
  description?: string;
  robots?: string;
  canonical?: string;
  og: Record<string, string>;
  twitter: Record<string, string>;
  jsonLd?: string;
  bodyClass: string;
  activeMenu: Record<string, string>;
  html: string;
};

export const menu = site.menu as MenuItem[];
export const sitePaths: string[] = site.paths;
const pathSet = new Set(sitePaths);

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bookerlab.com";

export function slugToPath(slug?: string[]) {
  return slug?.length ? `/${slug.map(decodeURIComponent).join("/")}/` : "/";
}

export function isSitePath(href: string) {
  return pathSet.has(href.split("#")[0]);
}

export function getPage(p: string): WpPage | null {
  const file = (p.replace(/^\/|\/$/g, "").replace(/\//g, "__") || "index") + ".json";
  const full = path.join(process.cwd(), "content", "pages", file);
  if (!pathSet.has(p) || !fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, "utf8"));
}
