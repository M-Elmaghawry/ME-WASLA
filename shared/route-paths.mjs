export const pageSlugs = Object.freeze({
  home: "", about: "about", features: "features", pricing: "pricing", tutorials: "tutorials",
  contact: "contact", faq: "faq", privacy: "privacy", terms: "terms", refund: "refund",
});

export const publicFeatureIds = Object.freeze([
  "chatbot", "flowBuilder", "comments", "instagram", "liveChat", "publishing", "sms", "email", "commerce", "analytics",
]);

export function validateBasePath(basePath) {
  if (!basePath.startsWith("/") || !basePath.endsWith("/") || /[?#\\]/.test(basePath) ||
      basePath.split("/").some((part) => part === "." || part === "..") ||
      (basePath !== "/" && basePath.slice(1, -1).split("/").some((part) => !part))) {
    throw new Error("Base path must be an absolute directory path ending in '/'.");
  }
  return basePath;
}

export function localizedPath(basePath, lang, page = "home", feature = "") {
  validateBasePath(basePath);
  if (lang !== "ar" && lang !== "en") throw new Error("Unsupported language.");
  let slug;
  if (feature) {
    if (!publicFeatureIds.includes(feature)) throw new Error("Unknown public feature.");
    slug = `feature-${feature}`;
  } else {
    if (!Object.hasOwn(pageSlugs, page)) throw new Error("Unknown page.");
    slug = pageSlugs[page];
  }
  return `${basePath}${lang}/${slug ? `${slug}/` : ""}`;
}

export function resolveRoute(pathname, basePath) {
  validateBasePath(basePath);
  const notFound = (lang = "ar") => ({ lang, page: "notFound", feature: "" });
  if (!pathname.startsWith(basePath)) return notFound();
  const parts = pathname.slice(basePath.length).replace(/\/+$/, "").split("/");
  const lang = parts[0] === "en" ? "en" : "ar";
  if (!["ar", "en"].includes(parts[0]) || parts.length > 2) return notFound(lang);
  const slug = parts[1] || "";
  if (slug.startsWith("feature-")) {
    const feature = slug.slice(8);
    return publicFeatureIds.includes(feature) ? { lang, page: "feature", feature } : notFound(lang);
  }
  const page = Object.keys(pageSlugs).find((key) => pageSlugs[key] === slug);
  return page ? { lang, page, feature: "" } : notFound(lang);
}

// Preserve query/hash state without introducing storage or market-selection behavior.
export function languageHref(href, basePath, targetLang) {
  if (targetLang !== "ar" && targetLang !== "en") throw new Error("Unsupported language.");
  const url = new URL(href);
  const route = resolveRoute(url.pathname, basePath);
  if (route.page !== "notFound") {
    url.pathname = localizedPath(basePath, targetLang, route.page, route.feature);
  } else {
    const relative = url.pathname.slice(basePath.length);
    url.pathname = /^(ar|en)(\/|$)/.test(relative)
      ? `${basePath}${relative.replace(/^(ar|en)/, targetLang)}`
      : localizedPath(basePath, targetLang);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function publicRoutes(basePath) {
  return ["ar", "en"].flatMap((lang) => [
    ...Object.keys(pageSlugs).map((page) => ({ lang, page, feature: "", pathname: localizedPath(basePath, lang, page) })),
    ...publicFeatureIds.map((feature) => ({ lang, page: "feature", feature, pathname: localizedPath(basePath, lang, "feature", feature) })),
  ]);
}
