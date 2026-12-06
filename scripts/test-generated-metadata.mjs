import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {publicRoutes,localizedPath} from '../shared/route-paths.mjs';
const root=new URL('../dist/',import.meta.url),base=process.env.SITE_BASE_PATH||'/ME-WASLA/';
test('all 40 generated canonical/alternate identities and metadata stay query-free',async()=>{
  const sitemap=await fs.readFile(new URL('sitemap.xml',root),'utf8');
  assert.equal([...sitemap.matchAll(/<loc>/g)].length,40);
  for(const route of publicRoutes(base)){
    const html=await fs.readFile(new URL(path.posix.join(route.pathname.slice(base.length),'index.html'),root),'utf8');
    const canonical=html.match(/rel="canonical" href="([^"]+)"/)[1],url=new URL(canonical);
    assert.equal(url.pathname,route.pathname);assert.equal(url.search,'');assert.equal(url.hash,'');
    for(const lang of ['ar','en'])assert(html.includes(`hreflang="${lang}" href="${url.origin}${localizedPath(base,lang,route.page,route.feature)}"`));
    assert(html.includes(`hreflang="x-default" href="${url.origin}${localizedPath(base,'ar',route.page,route.feature)}"`));
    assert(!/schema.org.*Offer|priceCurrency|__wasla_mock__/s.test(html));
  }
});
