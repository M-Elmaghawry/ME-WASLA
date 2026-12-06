import test from "node:test";
import assert from "node:assert/strict";
import { languageHref, localizedPath, publicRoutes, resolveRoute, validateBasePath } from "../shared/route-paths.mjs";

for (const base of ["/", "/ME-WASLA/"]) {
  test(`public URLs round-trip all 40 bilingual identities under ${base}`, () => {
    const routes = publicRoutes(base);
    assert.equal(routes.length, 40);
    assert.equal(new Set(routes.map((route) => route.pathname)).size, 40);
    for (const { pathname, ...identity } of routes) {
      assert.ok(pathname.endsWith("/") && !pathname.includes("//"));
      assert.deepEqual(resolveRoute(pathname, base), identity);
      assert.deepEqual(resolveRoute(pathname.slice(0, -1), base), identity);
    }
  });

  test(`language round-trip preserves feature, parameters, fragment and page under ${base}`, () => {
    for (const route of publicRoutes(base)) {
      const other = route.lang === "ar" ? "en" : "ar";
      const suffix = "?market=SA&plan=work&filter=a%26b#section";
      const href = `https://example.invalid${route.pathname}${suffix}`;
      const switched = languageHref(href, base, other);
      assert.equal(switched, localizedPath(base, other, route.page, route.feature) + suffix);
      assert.equal(languageHref(`https://example.invalid${switched}`, base, route.lang), route.pathname + suffix);
    }
  });

  test(`hidden and invalid URLs remain errors under ${base}`, () => {
    for (const path of ["ar/feature-messenger/", "en/missing/", "ar/feature-/", "ar/about/extra/", "ar//about/", "fr/about/"]) {
      assert.equal(resolveRoute(base + path, base).page, "notFound");
    }
    assert.equal(languageHref(`https://example.invalid${base}ar/missing/?x=1#z`, base, "en"), `${base}en/missing/?x=1#z`);
    assert.throws(() => localizedPath(base, "ar", "feature", "messenger"));
    assert.throws(() => localizedPath(base, "ar", "notFound"));
    assert.throws(() => languageHref(`https://example.invalid${base}ar/missing/`, base, "es"));
  });
}

test("base paths cannot contain traversal, query, fragment or duplicate separators", () => {
  for (const base of ["ME-WASLA/", "/ME-WASLA", "/../", "/./", "/a//", "/a?b/", "/a#b/", "/a\\b/"]) {
    assert.throws(() => validateBasePath(base));
  }
  assert.equal(resolveRoute("/other/ar/about/", "/ME-WASLA/").page, "notFound");
  assert.throws(() => localizedPath("/", "fr"));
});
