import type { ReactNode } from "react";
import type { WpPage } from "@/lib/content";
import Header from "./Header";
import Footer from "./Footer";
import WpHtml from "./WpHtml";

export default function SiteShell({ page, children }: { page: WpPage; children?: ReactNode }) {
  return (
    // WordPress put these classes on <body>; the exported CSS targets `.wp-body` instead.
    <div className={`wp-body ${page.bodyClass}`}>
      {page.jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />}
      <div className="site" id="page">
        <Header isFront={page.path === "/"} activeMenu={page.activeMenu} />
        <WpHtml html={page.html} slots={children} />
        <Footer />
      </div>
    </div>
  );
}
