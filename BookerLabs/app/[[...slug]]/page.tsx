import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import { getPage, sitePaths, slugToPath } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ slug?: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return sitePaths
    .filter((p) => !p.startsWith("/my-account/"))
    .map((p) => ({ slug: p.split("/").filter(Boolean) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getPage(slugToPath((await params).slug));
  return page ? pageMetadata(page) : {};
}

export default async function Page({ params }: Props) {
  const page = getPage(slugToPath((await params).slug));
  if (!page) notFound();
  return <SiteShell page={page} />;
}
