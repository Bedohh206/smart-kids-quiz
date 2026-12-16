import { useEffect } from "react";

const seoAttributes = [
  ['meta[name="description"]', "content"],
  ['meta[property="og:title"]', "content"],
  ['meta[property="og:description"]', "content"],
  ['meta[property="og:url"]', "content"],
  ['meta[name="twitter:title"]', "content"],
  ['meta[name="twitter:description"]', "content"],
  ['link[rel="canonical"]', "href"],
];

const initialSeo = typeof document === "undefined" ? null : {
  title: document.querySelector("title")?.getAttribute("data-seo-default") ?? document.title,
  attributes: seoAttributes.map(([selector, attribute]) => ({
    selector,
    attribute,
    value: document.head.querySelector(selector)?.getAttribute("data-seo-default")
      ?? document.head.querySelector(selector)?.getAttribute(attribute)
      ?? null,
  })),
};

export function restoreInitialSeoMeta() {
  if (!initialSeo) return;
  document.title = initialSeo.title;
  for (const { selector, attribute, value } of initialSeo.attributes) {
    const tag = document.head.querySelector(selector);
    if (!tag) continue;
    if (value === null) {
      tag.remove();
    } else {
      tag.setAttribute(attribute, value);
    }
  }
}

function upsertMeta(name, content, attr = "name") {
  if (!content) return;
  const selector = `meta[${attr}="${name}"]`;
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function upsertCanonical(url) {
  if (!url) return;
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", url);
}

export function applySeoMeta({ title, description, canonicalPath }) {
  if (typeof document === "undefined") return;

  if (title) {
    document.title = title;
    upsertMeta("og:title", title, "property");
    upsertMeta("twitter:title", title);
  }

  if (description) {
    upsertMeta("description", description);
    upsertMeta("og:description", description, "property");
    upsertMeta("twitter:description", description);
  }

  if (canonicalPath && typeof window !== "undefined") {
    const canonicalUrl = `${window.location.origin}${canonicalPath}`;
    upsertCanonical(canonicalUrl);
    upsertMeta("og:url", canonicalUrl, "property");
  }
}

export default function SeoMeta({ title, description, canonicalPath }) {
  useEffect(() => {
    applySeoMeta({ title, description, canonicalPath });
  }, [title, description, canonicalPath]);

  return null;
}
