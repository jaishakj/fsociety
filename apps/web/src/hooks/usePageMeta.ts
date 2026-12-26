import { useLayoutEffect } from "react";

import {
  CHRISTMAS_FAVICON_PATH,
  CHRISTMAS_OG_IMAGE_PATH,
  DEFAULT_FAVICON_PATH,
  formatChristmasPageTitle,
  isChristmasActive,
} from "@/config/christmasTheme";

interface PageMetaOptions {
  image?: string | null;
  type?: "website" | "product" | "article";
  priceAmount?: string;
  priceCurrency?: string;
  jsonLd?: Record<string, unknown> | null;
}

export function usePageMeta(
  title: string,
  description: string,
  path: string,
  options: PageMetaOptions = {},
) {
  const { image, type = "website", priceAmount, priceCurrency, jsonLd } = options;
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : "";

  useLayoutEffect(() => {
    const christmas = isChristmasActive();
    const resolvedTitle = formatChristmasPageTitle(title);
    document.title = resolvedTitle;

    const url = `${window.location.origin}${path}`;
    const defaultOg = christmas ? CHRISTMAS_OG_IMAGE_PATH : "/og-default.png";
    const ogImage = image
      ? image.startsWith("http")
        ? image
        : `${window.location.origin}${image}`
      : `${window.location.origin}${defaultOg}`;

    const svgIcon = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
    if (svgIcon) {
      svgIcon.href = christmas ? CHRISTMAS_FAVICON_PATH : DEFAULT_FAVICON_PATH;
    }

    setMeta("name", "description", description);
    setMeta("property", "og:site_name", "FSOCIETY");
    setMeta("property", "og:title", resolvedTitle);
    setMeta("property", "og:description", description);
    setMeta("property", "og:type", type === "product" ? "product" : type === "article" ? "article" : "website");
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", ogImage);
    setMeta("property", "og:image:width", "1200");
    setMeta("property", "og:image:height", "630");
    setMeta("property", "og:image:alt", resolvedTitle);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", resolvedTitle);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", ogImage);
    setMeta("name", "twitter:image:alt", resolvedTitle);
    if (type === "product" && priceAmount) {
      setMeta("property", "product:price:amount", priceAmount);
      setMeta("property", "product:price:currency", priceCurrency || "INR");
    } else {
      removeMeta("property", "product:price:amount");
      removeMeta("property", "product:price:currency");
    }

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = url;

    const scriptId = "fsociety-page-jsonld";
    const existingScript = document.getElementById(scriptId);
    if (serializedJsonLd) {
      const script = existingScript ?? document.createElement("script");
      script.id = scriptId;
      script.setAttribute("type", "application/ld+json");
      script.textContent = serializedJsonLd;
      if (!existingScript) document.head.append(script);
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [description, image, path, priceAmount, priceCurrency, serializedJsonLd, title, type]);
}

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.content = content;
}

function removeMeta(attribute: "name" | "property", key: string) {
  document.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)?.remove();
}
