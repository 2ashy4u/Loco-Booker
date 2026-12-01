"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import AOS from "aos";

// Replaces the jQuery/Bootstrap/WooCommerce scripts of the WordPress theme with one
// small set of delegated handlers. Markup stays exactly as WordPress rendered it.

const TRANSITION_MS = 350;

function reflow(el: HTMLElement) {
  void el.offsetHeight;
}

function showCollapse(el: HTMLElement) {
  if (el.classList.contains("show") || el.classList.contains("collapsing")) return;
  el.classList.remove("collapse");
  el.classList.add("collapsing");
  el.style.height = "0px";
  reflow(el);
  el.style.height = `${el.scrollHeight}px`;
  setTimeout(() => {
    el.classList.remove("collapsing");
    el.classList.add("collapse", "show");
    el.style.height = "";
  }, TRANSITION_MS);
}

function hideCollapse(el: HTMLElement) {
  if (!el.classList.contains("show") || el.classList.contains("collapsing")) return;
  el.style.height = `${el.getBoundingClientRect().height}px`;
  reflow(el);
  el.classList.add("collapsing");
  el.classList.remove("collapse", "show");
  el.style.height = "";
  setTimeout(() => {
    el.classList.remove("collapsing");
    el.classList.add("collapse");
  }, TRANSITION_MS);
}

function setTriggers(target: HTMLElement, open: boolean) {
  document.querySelectorAll<HTMLElement>(`[data-toggle="collapse"][data-target="#${target.id}"], [data-toggle="collapse"][href="#${target.id}"]`).forEach((t) => {
    t.classList.toggle("collapsed", !open);
    t.setAttribute("aria-expanded", String(open));
  });
}

function toggleCollapse(trigger: HTMLElement) {
  const sel = trigger.getAttribute("data-target") || trigger.getAttribute("href");
  if (!sel || !sel.startsWith("#")) return;
  const target = document.querySelector<HTMLElement>(sel);
  if (!target) return;
  const open = !target.classList.contains("show");
  const parentSel = target.getAttribute("data-parent");
  if (open && parentSel) {
    document.querySelectorAll<HTMLElement>(`${parentSel} .collapse.show`).forEach((o) => {
      if (o !== target) {
        hideCollapse(o);
        setTriggers(o, false);
      }
    });
  }
  if (open) showCollapse(target);
  else hideCollapse(target);
  setTriggers(target, open);
}

function closeDropdowns(except?: Element | null) {
  document.querySelectorAll(".dropdown.show").forEach((d) => {
    if (d === except) return;
    d.classList.remove("show");
    d.querySelector(".dropdown-menu")?.classList.remove("show");
    d.querySelector('[data-toggle="dropdown"]')?.setAttribute("aria-expanded", "false");
  });
}

/* ---------- Product gallery (WooCommerce flexslider replacement) ---------- */

function gallerySlides(g: Element) {
  return Array.from(g.querySelectorAll<HTMLElement>(".woocommerce-product-gallery__image"));
}

function galleryGo(g: Element, index: number) {
  const slides = gallerySlides(g);
  if (index < 0 || index >= slides.length) return;
  slides.forEach((s, i) => s.classList.toggle("flex-active-slide", i === index));
  g.querySelectorAll(".flex-control-thumbs img").forEach((t, i) => t.classList.toggle("flex-active", i === index));
  g.querySelector(".flex-prev")?.classList.toggle("flex-disabled", index === 0);
  g.querySelector(".flex-next")?.classList.toggle("flex-disabled", index === slides.length - 1);
}

function galleryIndex(g: Element) {
  return Math.max(0, gallerySlides(g).findIndex((s) => s.classList.contains("flex-active-slide")));
}

function zoomMove(slide: HTMLElement, e: MouseEvent) {
  const img = slide.querySelector<HTMLImageElement>("a img");
  const large = img?.dataset.large_image;
  const w = Number(img?.dataset.large_image_width);
  if (!img || !large || !w || w <= slide.offsetWidth) return;
  let zoom = slide.querySelector<HTMLImageElement>("img.zoomImg");
  if (!zoom) {
    zoom = document.createElement("img");
    zoom.className = "zoomImg";
    zoom.alt = "";
    zoom.setAttribute("role", "presentation");
    zoom.src = large;
    Object.assign(zoom.style, { position: "absolute", top: "0", left: "0", opacity: "0", width: `${w}px`, height: `${Number(img.dataset.large_image_height)}px`, border: "none", maxWidth: "none", maxHeight: "none", transition: "opacity .2s" });
    slide.style.position = "relative";
    slide.style.overflow = "hidden";
    slide.appendChild(zoom);
  }
  const r = slide.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  zoom.style.left = `${-(zoom.offsetWidth - r.width) * x}px`;
  zoom.style.top = `${-(zoom.offsetHeight - r.height) * y}px`;
  zoom.style.opacity = "1";
}

/* ---------- Lightbox (Magnific Popup markup, styled by its existing CSS) ---------- */

type LightboxItem = { src: string; title: string };

function openLightbox(items: LightboxItem[], start: number) {
  let index = start;
  const bg = document.createElement("div");
  bg.className = "mfp-bg mfp-ready";
  const wrap = document.createElement("div");
  wrap.className = "mfp-wrap mfp-gallery mfp-close-btn-in mfp-auto-cursor mfp-ready";
  wrap.tabIndex = -1;
  wrap.style.cssText = "top:0;position:fixed;overflow:hidden auto;";
  wrap.innerHTML = `<div class="mfp-container mfp-s-ready mfp-image-holder"><div class="mfp-content"><div class="mfp-figure"><button title="Close (Esc)" type="button" class="mfp-close">×</button><figure><img class="mfp-img" alt=""><figcaption><div class="mfp-bottom-bar"><div class="mfp-title"></div><div class="mfp-counter"></div></div></figcaption></figure></div></div>${items.length > 1 ? '<button title="Previous (Left arrow key)" type="button" class="mfp-arrow mfp-arrow-left mfp-prevent-close"></button><button title="Next (Right arrow key)" type="button" class="mfp-arrow mfp-arrow-right mfp-prevent-close"></button>' : ""}</div>`;
  const img = wrap.querySelector<HTMLImageElement>(".mfp-img")!;
  const render = () => {
    const item = items[index];
    img.src = item.src;
    img.style.maxHeight = `${window.innerHeight - 80}px`;
    wrap.querySelector(".mfp-title")!.textContent = item.title;
    wrap.querySelector(".mfp-counter")!.textContent = items.length > 1 ? `${index + 1} of ${items.length}` : "";
  };
  const go = (d: number) => {
    index = (index + d + items.length) % items.length;
    render();
  };
  const close = () => {
    bg.remove();
    wrap.remove();
    document.documentElement.style.overflow = "";
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  };
  wrap.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.classList.contains("mfp-arrow-left")) return go(-1);
    if (t.classList.contains("mfp-arrow-right")) return go(1);
    if (t === img && items.length > 1) return go(1);
    close();
  });
  document.addEventListener("keydown", onKey);
  document.documentElement.style.overflow = "hidden";
  document.body.append(bg, wrap);
  render();
  wrap.focus();
}

/* ---------- wc-gallery masonry ---------- */

function layoutMasonry() {
  document.querySelectorAll<HTMLElement>(".gallery-masonry").forEach((c) => {
    const items = Array.from(c.querySelectorAll<HTMLElement>(":scope > .gallery-item"));
    let columns = parseInt(c.dataset.columns || "3", 10) || 3;
    let gutter = parseInt(c.dataset.gutterWidth || "", 10);
    if (isNaN(gutter) || gutter > 30 || gutter < 0) gutter = 5;
    if (window.innerWidth <= 568) columns = 1;
    if (columns === 1) {
      c.removeAttribute("style");
      items.forEach((i) => i.removeAttribute("style"));
      c.style.height = "auto";
      return;
    }
    const width = Math.floor(c.getBoundingClientRect().width);
    const colWidth = Math.floor((width - gutter * (columns - 1)) / columns);
    const heights = new Array(columns).fill(0);
    c.style.position = "relative";
    items.forEach((item) => {
      Object.assign(item.style, { width: `${colWidth}px`, marginBottom: `${gutter}px`, padding: "0", position: "absolute", visibility: "visible" });
      const col = heights.indexOf(Math.min(...heights));
      item.style.left = `${col * (colWidth + gutter)}px`;
      item.style.top = `${heights[col]}px`;
      heights[col] += item.getBoundingClientRect().height + gutter;
    });
    c.style.height = `${Math.max(...heights)}px`;
  });
}

export default function SiteEnhancer() {
  const pathname = usePathname();

  useEffect(() => {
    AOS.init({ duration: 1500 });

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;

      const collapse = t.closest<HTMLElement>('[data-toggle="collapse"]');
      if (collapse) {
        e.preventDefault();
        toggleCollapse(collapse);
        return;
      }

      const dd = t.closest<HTMLElement>('[data-toggle="dropdown"]');
      if (dd) {
        e.preventDefault();
        const li = dd.parentElement!;
        const open = !li.classList.contains("show");
        closeDropdowns(li);
        li.classList.toggle("show", open);
        li.querySelector(".dropdown-menu")?.classList.toggle("show", open);
        dd.setAttribute("aria-expanded", String(open));
        return;
      }
      if (!t.closest(".dropdown-menu")) closeDropdowns();

      const tab = t.closest<HTMLAnchorElement>(".wc-tabs li a");
      if (tab) {
        e.preventDefault();
        const wrapper = tab.closest(".wc-tabs-wrapper, .woocommerce-tabs")!;
        const id = tab.getAttribute("href")!;
        wrapper.querySelectorAll(".wc-tabs li").forEach((li) => li.classList.toggle("active", li === tab.parentElement));
        wrapper.querySelectorAll<HTMLElement>(".wc-tab, .woocommerce-Tabs-panel").forEach((p) => {
          p.style.display = `#${p.id}` === id ? "" : "none";
        });
        return;
      }

      const gallery = t.closest(".woocommerce-product-gallery");
      if (gallery) {
        const thumb = t.closest<HTMLElement>(".flex-control-thumbs img");
        if (thumb) return galleryGo(gallery, Number(thumb.dataset.slide));
        if (t.closest(".flex-prev")) return (e.preventDefault(), galleryGo(gallery, galleryIndex(gallery) - 1));
        if (t.closest(".flex-next")) return (e.preventDefault(), galleryGo(gallery, galleryIndex(gallery) + 1));
        if (t.closest(".woocommerce-product-gallery__trigger, .woocommerce-product-gallery__image a")) {
          e.preventDefault();
          const items = gallerySlides(gallery).map((s) => {
            const img = s.querySelector<HTMLImageElement>("a img");
            return { src: img?.dataset.large_image || s.querySelector("a")?.href || "", title: img?.title || "" };
          });
          return openLightbox(items, galleryIndex(gallery));
        }
      }

      const galleryLink = t.closest<HTMLAnchorElement>(".gallery-link-file .gallery-item .gallery-icon a");
      if (galleryLink) {
        e.preventDefault();
        const container = galleryLink.closest(".gallery-link-file")!;
        const links = Array.from(container.querySelectorAll<HTMLAnchorElement>(".gallery-item:not(.clone) .gallery-icon a"));
        const items = links.map((a) => ({
          src: a.href,
          title: a.closest(".gallery-item")?.querySelector(".gallery-caption")?.textContent?.trim() || "",
        }));
        return openLightbox(items, links.indexOf(galleryLink));
      }
    };

    const onMove = (e: MouseEvent) => {
      const slide = (e.target as HTMLElement).closest<HTMLElement>(".woocommerce-product-gallery__image");
      if (slide) zoomMove(slide, e);
    };
    const onLeave = (e: MouseEvent) => {
      const slide = (e.target as HTMLElement).closest?.(".woocommerce-product-gallery__image");
      const zoom = slide?.querySelector<HTMLImageElement>("img.zoomImg");
      if (zoom && !slide!.contains(e.relatedTarget as Node)) zoom.style.opacity = "0";
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDropdowns();

    document.addEventListener("click", onClick);
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseout", onLeave);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", layoutMasonry);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseout", onLeave);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", layoutMasonry);
    };
  }, []);

  // Per-page setup after each client-side navigation.
  useEffect(() => {
    closeDropdowns();
    const nav = document.getElementById("navbarMainNav");
    if (nav?.classList.contains("show")) {
      nav.classList.remove("show");
      setTriggers(nav, false);
    }
    AOS.refreshHard();
    layoutMasonry();
    const imgs = document.querySelectorAll<HTMLImageElement>(".gallery-masonry img");
    imgs.forEach((img) => !img.complete && img.addEventListener("load", layoutMasonry, { once: true }));
    (window as unknown as { a2a?: { init_all?: () => void } }).a2a?.init_all?.();
  }, [pathname]);

  return null;
}
