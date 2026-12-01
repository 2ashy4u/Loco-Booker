import type { ReactNode } from "react";
import Link from "next/link";
import parse, { attributesToProps, domToReact, Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import { isSitePath } from "@/lib/content";
import NinjaForm from "./NinjaForm";
import HeroVideo from "./HeroVideo";

// Renders exported WordPress markup; swaps placeholders for React components
// and internal links for next/link (client-side navigation + prefetch).
export default function WpHtml({ html, slots }: { html: string; slots?: ReactNode }) {
  const options: HTMLReactParserOptions = {
    replace(node) {
      if (!(node instanceof Element)) return;
      const a = node.attribs;
      switch (a["data-next"]) {
        case "form-contact":
          return <NinjaForm form="contact" />;
        case "form-feedback":
          return <NinjaForm form="feedback" />;
        case "account":
          return <>{slots}</>;
        case "order-contact":
          return (
            <form className="cart" action="/connect/" method="get">
              <button type="submit" className="single_add_to_cart_button btn btn-primary">
                Contact Us to Order
              </button>
            </form>
          );
      }
      if (node.name === "div" && a["data-video"] && /\bbeck-hero\b/.test(a.class || "")) {
        const props = attributesToProps(a);
        return <HeroVideo className={a.class} style={props.style as React.CSSProperties} src={a["data-video"]} />;
      }
      if (node.name === "img" && a.fetchpriority) {
        const props = attributesToProps(a) as React.ImgHTMLAttributes<HTMLImageElement> & { fetchpriority?: string };
        const { fetchpriority, alt, ...imageProps } = props;
        return <img {...imageProps} alt={alt} fetchPriority={fetchpriority as "high" | "low" | "auto"} />;
      }
      if (node.name === "a" && a.href && isSitePath(a.href) && !a.target) {
        const { href, ...rest } = attributesToProps(a);
        return (
          <Link href={href as string} {...rest}>
            {domToReact(node.children as DOMNode[], options)}
          </Link>
        );
      }
    },
  };
  return <>{parse(html, options)}</>;
}
