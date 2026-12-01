// One-off exporter: crawls the archived WordPress site (running locally) and writes
// static content + assets for the Next.js app. Run: WP_ARCHIVE=<path> node scripts/export-wp.mjs
import * as cheerio from "cheerio";
import { transform } from "lightningcss";
import fs from "node:fs";
import path from "node:path";

const WP = process.env.WP_URL || "http://localhost:8088";
const ARCHIVE = path.resolve(
  process.env.WP_ARCHIVE ||
    "../site-archive-bookerlab-live-1794355643-MrLP2QwpHpeYAGBhzentTpK1NzDUKrYgGCw0",
);
const PROD = "https://bookerlab.com";
const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content");
const PAGES_DIR = path.join(CONTENT, "pages");
const PUBLIC = path.join(ROOT, "public");

// Paths handled by React (or dropped) rather than exported as snapshots.
const SKIP = [
  /^\/wp-/, /\/feed\/?$/, /^\/feed/, /^\/comments\//, /\?/, /\.(xml|php|txt)$/i,
  /^\/(cart|checkout)(\/|$)/, /^\/my-account\/.+/, /\/(trackback|embed)\/$/,
];
const ASSET_RE = /\/(?:wp-content|wp-includes)\/[^"'()\s,<>\\]+/g;

const assets = new Set();
const redirects = [];
const pages = [];
let menu = null;

const absOrigins = [
  WP.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  "https?:\\/\\/(?:www\\.)?bookerlab\\.com",
];
const ORIGIN_RE = new RegExp(`(?:${absOrigins.join("|")})(?=[/"'\\s)]|$)`, "gi");

// "https://bookerlab.com/x" -> "/x"; href="https://bookerlab.com" -> href="/"; bare origins in text -> production URL.
const toRelative = (s) =>
  s.replace(ORIGIN_RE, (m, offset, str) => {
    const next = str[offset + m.length] || "";
    return next === "/" ? "" : /["']/.test(next) ? "/" : PROD;
  });
const toProd = (s) => s.replace(ORIGIN_RE, PROD);

function collectAssets(text) {
  for (const m of text.matchAll(ASSET_RE)) assets.add(m[0].replace(/&amp;/g, "&").split(/[?#]/)[0]);
}

function normPath(href) {
  try {
    const u = new URL(href, WP);
    if (u.origin !== new URL(WP).origin && !/bookerlab\.com$/i.test(u.hostname)) return null;
    let p = decodeURI(u.pathname);
    if (!p.endsWith("/") && !path.extname(p)) p += "/";
    return u.search ? null : p;
  } catch {
    return null;
  }
}

async function fetchPage(p) {
  const res = await fetch(WP + encodeURI(p), { redirect: "manual" });
  if (res.status >= 300 && res.status < 400) {
    const to = normPath(res.headers.get("location") || "/");
    return { redirect: to };
  }
  if (res.status !== 200) return { status: res.status };
  return { html: await res.text() };
}

const CURRENT_RE = /\b(current-menu-item|current_page_item|current-menu-ancestor|current-menu-parent|current_page_parent|current_page_ancestor|current-page-ancestor|active)\b/g;

function extractMenu($) {
  const walk = (ul) =>
    ul.children("li").toArray().map((li) => {
      const $li = $(li);
      const a = $li.children("a").first();
      const sub = $li.children("ul");
      return {
        id: ($li.attr("id") || "").replace("menu-item-", ""),
        className: ($li.attr("class") || "").replace(CURRENT_RE, "").replace(/\s+/g, " ").trim(),
        title: a.text().trim(),
        href: toRelative(a.attr("href") || "#"),
        ...(sub.length ? { children: walk(sub) } : {}),
      };
    });
  return walk($("#main-menu"));
}

// Per page: menu item id -> the "current" classes WordPress added on that page.
function activeMenu($) {
  const out = {};
  $("#main-menu li").each((_, li) => {
    const cur = ($(li).attr("class") || "").match(CURRENT_RE);
    if (cur) out[($(li).attr("id") || "").replace("menu-item-", "")] = cur.join(" ");
  });
  return out;
}

function transformMain($, root) {
  root.find("script, noscript, link[rel=stylesheet]").remove();
  root.find("*").contents().filter((_, n) => n.type === "comment").remove();
  // Theme markup has stray quotes (`src="...""`) that parse into invalid attribute names.
  root.find("*").each((_, el) => {
    for (const k of Object.keys(el.attribs || {})) if (!/^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/.test(k)) delete el.attribs[k];
  });

  // Catalog-only shop: loop buttons become "Read more" links to the product.
  root.find("li.product a.button, li.product a.add_to_cart_button").each((_, el) => {
    const $a = $(el);
    const href = $a.closest("li.product").find("a.woocommerce-LoopProduct-link").attr("href") || $a.attr("href");
    $a.replaceWith(`<a href="${href}" class="button product_type_simple" aria-label="Read more about ${$a.closest("li.product").find(".woocommerce-loop-product__title").text().trim()}">Read more</a>`);
  });
  root.find("form.cart").replaceWith(
    '<div data-next="order-contact"></div>',
  );
  root.find("#review_form_wrapper, .woocommerce-notices-wrapper:empty").remove();

  // Product gallery: render the state flexslider produces so it works without jQuery.
  root.find(".woocommerce-product-gallery").each((_, g) => {
    const $g = $(g);
    $g.attr("style", "opacity: 1;");
    const slides = $g.find(".woocommerce-product-gallery__image");
    slides.each((i, s) => $(s).addClass(i === 0 ? "flex-active-slide" : "").attr("data-slide", String(i)));
    $g.prepend('<a href="#" class="woocommerce-product-gallery__trigger">🔍</a>');
    $g.find(".woocommerce-product-gallery__wrapper").wrap('<div class="flex-viewport"></div>');
    if (slides.length > 1) {
      const thumbs = slides
        .toArray()
        .map((s, i) => `<li><img src="${$(s).attr("data-thumb")}" alt="${$(s).attr("data-thumb-alt") || ""}" width="100" height="100" data-slide="${i}"${i === 0 ? ' class="flex-active"' : ""} loading="lazy"></li>`)
        .join("");
      $g.append(`<ol class="flex-control-nav flex-control-thumbs">${thumbs}</ol>`);
      $g.append('<ul class="flex-direction-nav"><li class="flex-nav-prev"><a class="flex-prev flex-disabled" href="#" tabindex="-1">Previous</a></li><li class="flex-nav-next"><a class="flex-next" href="#">Next</a></li></ul>');
    }
  });

  // Woo tabs: initial state normally set by woocommerce.js.
  root.find(".wc-tabs-wrapper").each((_, w) => {
    const $w = $(w);
    $w.find("ul.wc-tabs li").first().addClass("active");
    $w.find(".wc-tab").each((i, p) => i > 0 && $(p).attr("style", "display: none;"));
  });

  // Ninja Forms render client-side; swap in placeholders for our React forms.
  root.find(".nf-form-cont").each((_, el) => {
    const id = ($(el).attr("id") || "").match(/nf-form-(\d+)/)?.[1];
    $(el).replaceWith(`<div data-next="form-${id === "2" ? "feedback" : "contact"}"></div>`);
  });
  root.find("iframe:not([loading])").attr("loading", "lazy");
  // My Account: React renders the WooCommerce account UI here.
  root.find(".woocommerce-account .entry-content > .woocommerce, .entry-content > .woocommerce:has(form.woocommerce-form-login)")
    .replaceWith('<div data-next="account"></div>');
}

function headMeta($) {
  const m = (sel, attr = "content") => $(sel).attr(attr);
  const og = {};
  $('meta[property^="og:"]').each((_, e) => {
    const k = $(e).attr("property").slice(3);
    if (!(k in og)) og[k] = toProd($(e).attr("content") || "");
  });
  const tw = {};
  $('meta[name^="twitter:"]').each((_, e) => (tw[$(e).attr("name").slice(8)] = $(e).attr("content")));
  return {
    title: $("title").first().text(),
    description: m('meta[name="description"]'),
    robots: m('meta[name="robots"]'),
    canonical: m('link[rel="canonical"]', "href") ? toProd(m('link[rel="canonical"]', "href")) : undefined,
    og,
    twitter: tw,
    jsonLd: $('script[type="application/ld+json"].yoast-schema-graph').html()
      ? toProd($('script[type="application/ld+json"].yoast-schema-graph').html())
      : undefined,
  };
}

const cssOrder = [];
const cssMedia = new Map();
const inlineCss = [];

function collectCss($) {
  $('link[rel="stylesheet"]').each((_, e) => {
    const href = $(e).attr("href");
    if (!href?.startsWith(WP)) return;
    const clean = href.split("?")[0];
    if (!cssOrder.includes(clean)) {
      cssOrder.push(clean);
      cssMedia.set(clean, $(e).attr("media") || "all");
    }
  });
  $("style").each((_, e) => {
    const css = $(e).html().trim();
    if (css && !inlineCss.includes(css)) inlineCss.push(css);
  });
}

function slugFile(p) {
  return (p.replace(/^\/|\/$/g, "").replace(/\//g, "__") || "index") + ".json";
}

async function crawl() {
  const sm = await (await fetch(`${WP}/sitemap_index.xml`)).text();
  const queue = ["/"];
  for (const s of sm.match(/<loc>[^<]+/g).map((x) => x.slice(5))) {
    const xml = await (await fetch(s)).text();
    for (const u of xml.match(/<loc>[^<]+/g) || []) {
      const p = normPath(u.slice(5));
      if (p && !p.startsWith("/wp-content/")) queue.push(p);
    }
  }
  const seen = new Set();
  while (queue.length) {
    const p = queue.shift();
    if (seen.has(p) || SKIP.some((r) => r.test(p)) || path.extname(p)) continue;
    seen.add(p);
    const r = await fetchPage(p);
    if (r.redirect) {
      redirects.push({ source: p, destination: r.redirect });
      queue.push(r.redirect);
      continue;
    }
    if (!r.html) {
      console.warn("skip", p, r.status);
      continue;
    }
    const $ = cheerio.load(r.html);
    collectCss($);
    if (!menu) menu = extractMenu($);

    const $page = $("#page");
    const main = $("<div></div>");
    $page.children().each((_, c) => {
      const id = $(c).attr("id");
      if (id === "wrapper-navbar" || id === "wrapper-footer") return;
      main.append($(c).clone());
    });
    transformMain($, main);
    const html = toRelative(main.html()).replace(/\n\s*\n+/g, "\n");
    collectAssets(html);

    for (const a of main.find("a[href]").toArray()) {
      const np = normPath($(a).attr("href"));
      if (np && !seen.has(np)) queue.push(np);
    }

    const bodyClass = ($("body").attr("class") || "").replace("woocommerce-no-js", "woocommerce-js");
    const rec = { path: p, ...headMeta($), bodyClass, activeMenu: activeMenu($), html };
    pages.push(rec);
    fs.writeFileSync(path.join(PAGES_DIR, slugFile(p)), JSON.stringify(rec));
    console.log("ok", p);
  }
}

// WordPress 404 template, rendered by app/not-found.tsx.
async function export404() {
  const res = await fetch(`${WP}/this-page-does-not-exist-404/`);
  const $ = cheerio.load(await res.text());
  const main = $("<div></div>");
  $("#page").children().each((_, c) => {
    const id = $(c).attr("id");
    if (id !== "wrapper-navbar" && id !== "wrapper-footer") main.append($(c).clone());
  });
  transformMain($, main);
  const html = toRelative(main.html()).replace(/\n\s*\n+/g, "\n");
  collectAssets(html);
  const rec = { path: "/404/", ...headMeta($), bodyClass: ($("body").attr("class") || "").replace("woocommerce-no-js", "woocommerce-js"), activeMenu: activeMenu($), html };
  fs.writeFileSync(path.join(CONTENT, "404.json"), JSON.stringify(rec));
}

async function buildCss() {
  const parts = [];
  for (const href of cssOrder) {
    // Not needed: wp-admin icons, the (empty) social feed, and the WooCommerce lightbox we replace.
    if (/dashicons|feed-them-social|photoswipe/.test(href)) continue;
    let css = await (await fetch(href)).text();
    const base = new URL(href);
    css = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (all, q, u) => {
      if (/^(data:|https?:|#)/.test(u)) return all;
      const abs = new URL(u, base);
      if (abs.origin === base.origin) assets.add(abs.pathname);
      return `url("${abs.pathname}${abs.hash || ""}")`;
    });
    const media = cssMedia.get(href);
    parts.push(`/* ${base.pathname} */\n` + (media && media !== "all" ? `@media ${media} {\n${css}\n}` : css));
  }
  parts.push(...inlineCss);
  let out = toRelative(parts.join("\n"));
  // Drop old IE property hacks (`*zoom: 1`, `_height: 0`) that modern CSS parsers reject.
  out = out.replace(/([;{\s])[*_][a-z-]+\s*:[^;}]*;?/g, "$1");
  // Body classes live on a `.wp-body` wrapper div in Next, so qualified `body` selectors
  // (`body.home`, `body:not(.home)`, `:where(body:not(...))`) must target that wrapper.
  out = out.replace(/(^|[\s,>{}(+~])body(?=[.:#[])/g, "$1.wp-body");
  collectAssets(out);
  // Browsers silently skip broken rules (the WP custom CSS has a stray "}"); do the same, then minify.
  const { code, warnings } = transform({ filename: "wp.css", code: Buffer.from(out), minify: true, errorRecovery: true });
  if (warnings.length) console.log(`css: ${warnings.length} invalid rules dropped`);
  fs.writeFileSync(path.join(ROOT, "app", "wp.css"), code);
}

function copyAssets() {
  let bytes = 0;
  const missing = [];
  for (const a of assets) {
    let rel;
    try {
      rel = decodeURIComponent(a);
    } catch {
      rel = a;
    }
    const src = path.join(ARCHIVE, rel);
    const dest = path.join(PUBLIC, rel);
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) {
      missing.push(rel);
      continue;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    bytes += fs.statSync(src).size;
  }
  console.log(`assets: ${assets.size - missing.length} copied (${(bytes / 1e6).toFixed(1)} MB), ${missing.length} missing`);
  if (missing.length) fs.writeFileSync(path.join(CONTENT, "missing-assets.txt"), missing.join("\n"));
}

// SKIP_ASSETS=1 re-exports pages/CSS only and leaves public/wp-content as is.
const SKIP_ASSETS = process.env.SKIP_ASSETS === "1";
fs.rmSync(PAGES_DIR, { recursive: true, force: true });
if (!SKIP_ASSETS) fs.rmSync(path.join(PUBLIC, "wp-content"), { recursive: true, force: true });
fs.mkdirSync(PAGES_DIR, { recursive: true });
await crawl();
await export404();
await buildCss();
// Header/footer assets referenced by React components.
for (const a of ["/wp-content/uploads/2019/03/logo.svg", "/wp-content/themes/understrap/img/logo-purple.svg",
  "/wp-content/themes/understrap/img/facebook.svg", "/wp-content/themes/understrap/img/twitter.svg",
  "/wp-content/themes/understrap/img/IG.svg", "/wp-content/themes/understrap/img/youtube.svg",
  "/wp-content/uploads/2019/04/cropped-favicon-32x32.png", "/wp-content/uploads/2019/04/cropped-favicon-192x192.png",
  "/wp-content/uploads/2019/04/cropped-favicon-180x180.png"]) assets.add(a);
if (!SKIP_ASSETS) copyAssets();
fs.writeFileSync(
  path.join(CONTENT, "site.json"),
  JSON.stringify({ menu, redirects, paths: pages.map((p) => p.path).sort() }, null, 2),
);
console.log(`pages: ${pages.length}, redirects: ${redirects.length}`);
