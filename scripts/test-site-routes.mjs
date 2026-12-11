import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import { fileURLToPath, pathToFileURL } from "node:url";
import { publicRoutes, localizedPath } from "../shared/route-paths.mjs";
import { markets } from "../data/market-catalog.mjs";
import { requestCopy } from "../data/manual-request-copy.mjs";
import { formatMoney } from "../shared/money.mjs";

const option = (key, fallback) => {
  const i = process.argv.indexOf(`--${key}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.resolve(root, option("dist", "dist"));
const base = option("base", "/ME-WASLA/");
const widths = option("widths", "375,390,768,1024,1440").split(",").map(Number);
const output = path.resolve(root, option("output", "../audit-output/phase1a-browser-results.json"));
const screenshots = option("screenshots", "");
const allowFonts = process.argv.includes("--allow-fonts");
const routes = publicRoutes(base);
const tests = [], pageErrors = [], externalRequests = [], requests = [];
const check = (name, pass, evidence = {}, category = "regression") => tests.push({ name, status: pass ? "PASS" : "FAIL", category, ...evidence });
const skip = (name, reason, category) => tests.push({ name, status: "SKIPPED", category, reason });
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".xml": "application/xml", ".txt": "text/plain" };
const server = http.createServer(async (req, res) => {
  requests.push({ method: req.method, url: req.url });
  if (!["GET", "HEAD"].includes(req.method)) { res.writeHead(405); res.end(); return; }
  try {
    const url = new URL(req.url, "http://localhost");
    if (base !== "/" && url.pathname === base.slice(0, -1)) { res.writeHead(301, { Location: base + url.search }); res.end(); return; }
    if (!url.pathname.startsWith(base)) { res.writeHead(404); res.end(); return; }
    let file = path.resolve(dist, `.${decodeURIComponent(url.pathname.slice(base.length - 1))}`);
    if (file !== dist && !file.startsWith(dist + path.sep)) { res.writeHead(403); res.end(); return; }
    let status = 200;
    try {
      if ((await fs.stat(file)).isDirectory()) {
        if (!url.pathname.endsWith("/")) { res.writeHead(301, { Location: url.pathname + "/" + url.search }); res.end(); return; }
        file = path.join(file, "index.html");
      }
      await fs.access(file);
    } catch { status = 404; file = path.join(dist, "404.html"); }
    res.writeHead(status, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
    res.end(req.method === "HEAD" ? undefined : await fs.readFile(file));
  } catch { res.writeHead(500); res.end(); }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  // Run static checks even when browser tooling is unavailable.
  const titles = [];
  for (const route of routes) {
    const response = await fetch(origin + route.pathname);
    const html = await response.text();
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    const configuredOrigin = canonical ? new URL(canonical).origin : "";
    const alternate = (lang) => html.includes(`hreflang="${lang}" href="${configuredOrigin}${localizedPath(base, lang, route.page, route.feature)}"`);
    titles.push(html.match(/<title>(.*?)<\/title>/s)?.[1]);
    const assets = [...html.matchAll(/(?:href|src)="([^"]*\/assets\/[^\"]+)"/g)].map((x) => x[1]);
    const assetStatuses = await Promise.all(assets.map(async (asset) => (await fetch(origin + asset)).status));
    check(`generated metadata/assets ${route.pathname}`, response.status === 200 &&
      canonical === `${configuredOrigin}${route.pathname}` && Boolean(configuredOrigin) && alternate("ar") && alternate("en") &&
      html.includes(`hreflang="x-default" href="${configuredOrigin}${localizedPath(base, "ar", route.page, route.feature)}"`) &&
      html.includes(`lang="${route.lang}" dir="${route.lang === "ar" ? "rtl" : "ltr"}"`) &&
      assets.length === 2 && assetStatuses.every((x) => x === 200), { canonical, path: route.pathname }, "canonical");
    if (route.page !== "home") {
      const alias = await fetch(origin + route.pathname.slice(0, -1), { redirect: "manual" });
      check(`slashless alias redirects ${route.pathname}`, alias.status === 301 && alias.headers.get("location") === route.pathname);
    }
  }
  check("40 unique localized static titles", titles.length === 40 && new Set(titles).size === 40);
  const sitemap = await fs.readFile(path.join(dist, "sitemap.xml"), "utf8");
  const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((x) => new URL(x[1]).pathname);
  check("sitemap exactly matches public route URLs", locations.length === 40 && new Set(locations).size === 40 && routes.every((r) => locations.includes(r.pathname)));
  check("hidden feature excluded from sitemap", !sitemap.includes("feature-messenger"));

  let automation;
  try {
    const module = process.env.PLAYWRIGHT_MODULE;
    automation = await import(module ? pathToFileURL(path.resolve(module)).href : "playwright-core");
    browser = await automation.chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_BROWSER ? { channel: process.env.PLAYWRIGHT_BROWSER } : {}) });
  } catch (error) {
    tests.push({ name: "browser environment", status: "BLOCKED", reason: `${error.message}. Supply PLAYWRIGHT_MODULE and an installed PLAYWRIGHT_BROWSER; no download is attempted.` });
  }
  if (browser) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const fontResponses = new Map();
    await context.route("**/*", async (route) => {
      const requestOrigin = new URL(route.request().url()).origin;
      const fontOrigin = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"].includes(requestOrigin);
      if (allowFonts && fontOrigin) {
        // Routing disables Chromium's HTTP cache. Reuse only these immutable test
        // asset responses rather than downloading fonts on every page refresh.
        const url = route.request().url();
        if (!fontResponses.has(url)) fontResponses.set(url, (async () => {
          const response = await route.fetch({ timeout: 20000 });
          const headers = response.headers();
          delete headers["content-encoding"];
          delete headers["content-length"];
          return { status: response.status(), headers, body: await response.body() };
        })());
        try { await route.fulfill(await fontResponses.get(url)); }
        catch { fontResponses.delete(url); await route.abort(); }
      }
      else if (requestOrigin === origin) await route.continue();
      else { externalRequests.push(route.request().url()); await route.abort(); }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.setDefaultNavigationTimeout(allowFonts ? 20000 : 5000);
    page.on("pageerror", (error) => pageErrors.push({ url: page.url(), message: error.message }));
    const visit = async (pathname) => {
      const response = await page.goto(origin + pathname, { waitUntil: "load" });
      await page.locator("main h1").waitFor();
      return response;
    };
    const ensureNav = async () => {
      if (await page.locator(".mobile-menu-toggle").isVisible() && await page.locator(".mobile-menu-toggle").getAttribute("aria-expanded") !== "true") await page.locator(".mobile-menu-toggle").click();
    };

    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      for (const route of routes) {
        const response = await visit(route.pathname);
        const snapshot = await page.evaluate(() => {
          const all = (selector) => [...document.querySelectorAll(selector)];
          const ids = all("[id]").map((x) => x.id);
          return {
            lang: document.documentElement.lang, dir: document.documentElement.dir, path: location.pathname,
            title: document.title, canonical: document.querySelector('link[rel="canonical"]').href,
            headings: all("h1").length, main: all("main").length, header: all("header").length, footer: all("footer").length,
            scrollWidth: document.documentElement.scrollWidth,
            duplicates: ids.filter((x, i) => ids.indexOf(x) !== i), missingAlt: all("img:not([alt])").length,
            unlabeled: all("input,select,textarea,button").filter((x) => !x.labels?.length && !x.getAttribute("aria-label") && !x.textContent.trim()).length,
            description: document.querySelector('meta[name="description"]').content,
            text: document.querySelector("main").innerText,
          };
        });
        check(`route/locale/semantics ${width}px ${route.pathname}`, response.status() === 200 && snapshot.path === route.pathname &&
          snapshot.lang === route.lang && snapshot.dir === (route.lang === "ar" ? "rtl" : "ltr") && snapshot.headings === 1 &&
          snapshot.main === 1 && snapshot.header === 1 && snapshot.footer === 1 && snapshot.duplicates.length === 0 &&
          snapshot.missingAlt === 0 && snapshot.unlabeled === 0 && Boolean(snapshot.description) && !snapshot.text.includes("undefined"));
        check(`no horizontal overflow ${width}px ${route.pathname}`, snapshot.scrollWidth <= width + 1, { scrollWidth: snapshot.scrollWidth });
        check(`rendered canonical ${width}px ${route.pathname}`, snapshot.canonical === origin + route.pathname, {}, "canonical");

        if (width === 1440) {
          const suffix = "?market=SA&plan=work&tag=a%26b#section";
          await visit(route.pathname + suffix);
          await page.evaluate(() => localStorage.setItem("audit-market-preference", "SA"));
          const other = route.lang === "ar" ? "en" : "ar";
          const target = localizedPath(base, other, route.page, route.feature) + suffix;
          await page.locator(".language-switch").click();
          check(`header counterpart ${route.pathname}`, page.url() === origin + target, {}, "language");
          await page.goBack();
          await page.locator(".footer-language").click();
          check(`footer counterpart ${route.pathname}`, page.url() === origin + target, {}, "footer-language");
          check(`preferences untouched ${route.pathname}`, await page.evaluate(() => localStorage.getItem("audit-market-preference")) === "SA");
          await page.reload();
          check(`direct refresh ${route.pathname}`, await page.locator("main h1").count() === 1 && await page.locator("html").getAttribute("lang") === other);
        }
        if (screenshots && [375,768,1440].includes(width) && ["home","contact","pricing","privacy"].includes(route.page)) {
          const directory = path.resolve(root, screenshots);
          await fs.mkdir(directory, { recursive: true });
          await visit(route.pathname);
          await page.screenshot({ path: path.join(directory, `${route.lang}-${route.page}-${width}.png`), fullPage: true });
        }
      }
      console.log(`Verified 40 routes at ${width}px`);
    }

    for (const lang of ["ar", "en"]) {
      const href = (p) => localizedPath(base, lang, p);
      for (const width of [320,375,390,768,800,820,821,850,900,980]) {
        await page.setViewportSize({ width, height: 844 });
        await visit(href("about"));
        await page.locator(".mobile-menu-toggle").click();
        check(`menu opens ${lang} ${width}`, await page.locator(".mobile-menu-toggle").getAttribute("aria-expanded") === "true" && await page.evaluate(() => getComputedStyle(document.body).overflow === "hidden"));
        await page.keyboard.press("Escape");
        check(`Escape closes and returns focus ${lang} ${width}`, await page.locator(".mobile-menu-toggle").getAttribute("aria-expanded") === "false" && await page.evaluate(() => document.activeElement.classList.contains("mobile-menu-toggle") && getComputedStyle(document.body).overflow !== "hidden"), {}, "escape");
        await ensureNav();
        await page.locator(".skip-link").focus(); await page.keyboard.press("Enter");
        check(`skip link closes menu without losing content ${lang} ${width}`, await page.evaluate(() => !document.body.classList.contains("menu-open") && document.activeElement.id === "main-content"));
        await ensureNav(); await page.locator(`.nav-link[href="${href("features")}"]`).click();
        await ensureNav(); await page.goBack();
        check(`Back clears stale lock ${lang} ${width}`, await page.evaluate(() => !document.body.classList.contains("menu-open") && getComputedStyle(document.body).overflow !== "hidden") && new URL(page.url()).pathname === href("about"), {}, "mobile-scroll");
        await page.goForward();
        check(`Forward route ${lang} ${width}`, new URL(page.url()).pathname === href("features") && !await page.locator("body").evaluate((x) => x.classList.contains("menu-open")));
        await ensureNav(); await page.setViewportSize({ width: 1024, height: 1000 });
        await page.waitForFunction(() => !document.body.classList.contains("menu-open"));
        check(`desktop resize unlocks ${lang} ${width}`, await page.evaluate(() => getComputedStyle(document.body).overflow !== "hidden" && !document.getElementById("primary-nav").inert));
        await page.setViewportSize({ width: 390, height: 844 });
        await ensureNav(); await page.locator(".language-switch").click();
        check(`mobile language switch closes menu ${lang} ${width}`, !await page.locator("body").evaluate((x) => x.classList.contains("menu-open")) && new URL(page.url()).pathname === localizedPath(base, lang === "ar" ? "en" : "ar", "features"));
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      await visit(href("about"));
      await page.locator(`.nav-link[href="${href("features")}"]`).focus(); await page.keyboard.press("Enter");
      check(`route focus reaches content ${lang}`, await page.evaluate(() => document.querySelector("main").contains(document.activeElement)), {}, "route-focus");
      await visit(href("about"));
      const popupEvent = context.waitForEvent("page");
      await page.locator(`.nav-link[href="${href("features")}"]`).click({ modifiers: ["Control"] });
      const popup = await popupEvent; await popup.waitForLoadState();
      check(`Ctrl-click retains tab ${lang}`, new URL(page.url()).pathname === href("about") && new URL(popup.url()).pathname === href("features"), {}, "modified-click");
      await popup.close();
      await visit(href("features")); await page.locator('[data-filter="automation"]').click();
      check(`feature filter works ${lang}`, await page.locator("[data-feature-category]:visible").count() === 3);
      skip(`feature-detail card links ${lang}`, "Intentionally deferred: feature details remain unverified placeholders; do not publish new availability claims in Phase 1A.", "feature-details");
      check(`feature links stay deferred ${lang}`, await page.locator(".feature-card a").count() === 0);
      await visit(href("faq")); await page.locator("summary").first().click();
      check(`FAQ native interaction ${lang}`, await page.locator("details[open]").count() === 1);
      await visit(href("tutorials"));
      for (const selector of ["#tutorial-search", "#tutorial-category"]) {
        await page.locator(selector).focus();
        const visible = await page.locator(selector).evaluate((x) => getComputedStyle(x).outlineStyle !== "none" || getComputedStyle(x).boxShadow !== "none" || getComputedStyle(x.parentElement).boxShadow !== "none");
        check(`tutorial focus indicator ${lang} ${selector}`, visible, {}, "tutorial-focus");
      }
      await page.locator("#tutorial-search").fill("nonexistent topic");
      check(`tutorial empty results ${lang}`, await page.locator("#tutorial-no-results").isVisible());
      await visit(href("contact"));
      check(`unavailable contact clear before input ${lang}`, await page.locator("#contact-availability").isVisible() && await page.locator('[type="submit"]').isDisabled() &&
        await page.locator("input[name=name]").isDisabled() && await page.locator(".contact-form").evaluate((form) => form.querySelector("#contact-availability").compareDocumentPosition(form.querySelector("fieldset")) & Node.DOCUMENT_POSITION_FOLLOWING));
      check(`consent policy link ${lang}`, await page.locator(".consent-label a").getAttribute("href") === href("privacy"), {}, "consent");
      await page.locator(".consent-label a").click();
      check(`policy reachable from inactive form ${lang}`, new URL(page.url()).pathname === href("privacy"));
      await visit(href("contact"));
      await page.locator("form").evaluate((form) => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
      check(`programmatic inactive submit never succeeds ${lang}`, (await page.locator("#form-status").innerText()).includes(lang === "ar" ? "غير" : "not configured"));
      await visit(href("contact") + "?mock=1&mode=test&enableRequests=true");
      check(`query cannot enable ordinary collection ${lang}`, await page.locator('[type="submit"]').isDisabled() && await page.locator("#synthetic-example").count() === 0);
      await visit(href("pricing"));
      check(`pricing remains provisional/inactive ${lang}`, await page.locator(".pricing-card").count() === 5 && await page.locator(".plan-button:disabled").count() === 5 && await page.locator(".regional-price").count() === 5 && (await page.locator(".regional-price").allTextContents()).every(value => value.trim() === (lang === "ar" ? "السعر قيد التأكيد" : "Price to be confirmed")) && !/\b\d[\d,.]*\s*(?:EGP|SAR|AED|KWD|QAR|BHD|OMR|USD)\b|(?:جنيه|ريال|درهم|دينار)\s*\d/.test(await page.locator("main").innerText()));
      check(`sign-in visibly unavailable ${lang}`, await page.locator('.nav-login[aria-disabled="true"] small').count() === 1 && await page.locator(".nav-cta").getAttribute("href") === href("features"));
      for (const policy of ["privacy", "terms", "refund"]) {
        await visit(href(policy));
        check(`preliminary legal notice retained ${lang} ${policy}`, (await page.locator(".legal-updated").innerText()).includes(lang === "ar" ? "قبل الإطلاق" : "Pre-launch"));
      }
    }

    await visit(base + "?original=1#fragment");
    check("root remains Arabic with query/hash", page.url() === origin + localizedPath(base, "ar") + "?original=1#fragment");
    for(const width of widths)for(const lang of ['ar','en']){
      await page.setViewportSize({width,height:1000});
      await visit(localizedPath(base,lang,'pricing')+'?market=EG&plan=work');
      const expected=[9000,16000,29000,70000,140000].map(amount=>formatMoney(amount,'EGP',lang));
      check(`approved Egypt monthly cards ${lang} ${width}`,JSON.stringify(await page.locator('.regional-price').allTextContents())===JSON.stringify(expected)&&await page.locator('[data-price-state=provisional]').count()===5&&(await page.locator('.regional-currency').allTextContents()).every(text=>text===requestCopy[lang].monthly));
      check(`approved Egypt comparison and disclosure ${lang} ${width}`,JSON.stringify(await page.locator('.comparison-price-row td').allTextContents())===JSON.stringify(expected.map(value=>value+' · '+requestCopy[lang].monthly))&&await page.locator('.provisional-price-notice').count()===2&&(await page.locator('.provisional-price-notice').allTextContents()).every(value=>value===requestCopy[lang].priceDisclaimer));
      check(`Egypt stays prelaunch, accessible and contained ${lang} ${width}`,await page.locator('.plan-button:disabled').count()===5&&await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&!(await page.locator('script[type="application/ld+json"]').allTextContents()).some(value=>/"@type"\s*:\s*"(?:Offer|AggregateOffer)"/.test(value)));
      if(screenshots){const directory=path.resolve(root,screenshots);await fs.mkdir(directory,{recursive:true});await page.screenshot({path:path.join(directory,`${lang}-pricing-EG-${width}.png`),fullPage:true});}
      if(await page.locator('.mobile-menu-toggle').isVisible())await page.locator('.mobile-menu-toggle').click();
      await page.locator('.language-switch').click();
      const other=lang==='ar'?'en':'ar';
      check(`Egypt language remains independent ${lang} ${width}`,await page.locator('#pricing-market').inputValue()==='EG'&&await page.locator('[data-select-plan=work]').getAttribute('aria-pressed')==='true'&&JSON.stringify(await page.locator('.regional-price').allTextContents())===JSON.stringify([9000,16000,29000,70000,140000].map(amount=>formatMoney(amount,'EGP',other))));
      await visit(localizedPath(base,lang,'pricing')+'?market=EG');
      for(const market of markets.filter(m=>m.id!=='EG')){
        await page.locator('#pricing-market').selectOption(market.id);
        check(`no FX or unauthorized price ${market.id} ${lang} ${width}`,await page.locator('#selected-currency').innerText()===market.currency&&await page.locator('[data-price-state=unknown]').count()===5&&(await page.locator('.regional-price').allTextContents()).every(value=>value===requestCopy[lang].price)&&(await page.locator('.comparison-price-row td').allTextContents()).every(value=>value===requestCopy[lang].price)&&await page.locator('.provisional-price-notice').count()===0);
      }
      await page.locator('#pricing-market').selectOption('');
      check(`no implicit Egypt fallback ${lang} ${width}`,await page.locator('[data-price-state=unknown]').count()===5&&await page.locator('#selected-currency').innerText()==='—');
    }
    for (const path of [base + "en/not-real/", base + "ar/feature-messenger/"]) {
      const response = await visit(path);
      check(`real 404 and noindex ${path}`, response.status() === 404 && (await page.locator("main").innerText()).includes("404") && await page.locator('meta[name="robots"][content*="noindex"]').count() === 1 && await page.locator('link[rel="alternate"][hreflang]').count() === 0, {}, "404");
    }
    await visit(localizedPath(base, "en", "about") + "#%broken");
    await page.locator(".language-switch").click();
    check("navigation survives malformed fragment", new URL(page.url()).pathname === localizedPath(base, "ar", "about"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    check("reduced-motion respected", await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior) === "auto");
    check("no browser runtime errors", pageErrors.length === 0, { pageErrors });
    check("no data submission requests", requests.every((x) => x.method === "GET" || x.method === "HEAD"));
    if (allowFonts) {
      await page.evaluate(() => document.fonts.ready);
      check("real Cairo font loaded", await page.evaluate(() => [...document.fonts].some((font) => font.family === "Cairo" && font.status === "loaded")), {}, "font-loading");
    } else {
      skip("real webfont loading", "External requests are blocked for deterministic offline tests; use --allow-fonts for the optional asset pass.", "environment");
    }
    skip("full screen-reader/physical-device WCAG audit", "Not available in this automated browser matrix; semantic and keyboard checks executed.", "environment");
  }
} catch (error) {
  tests.push({ name: "suite execution", status: "FAIL", reason: error.stack });
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
  const counts = Object.fromEntries(["PASS", "FAIL", "SKIPPED", "BLOCKED"].map((status) => [status.toLowerCase(), tests.filter((x) => x.status === status).length]));
  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.writeFile(output, JSON.stringify({ scope: "Local production build; no deployment or live form submission", base, widths, counts, tests, pageErrors, externalRequests: [...new Set(externalRequests)] }, null, 2) + "\n");
  console.log(JSON.stringify({ counts, output, failures: tests.filter((x) => x.status === "FAIL" || x.status === "BLOCKED") }, null, 2));
  if (counts.fail || counts.blocked) process.exitCode = 1;
}
