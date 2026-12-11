import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {publicRoutes,localizedPath} from '../shared/route-paths.mjs';
const root=new URL('../dist/',import.meta.url),base=process.env.SITE_BASE_PATH||'/ME-WASLA/';
test('SVG favicon is base-aware in every generated document and optional image exports stay absent',async()=>{
  const pages=['index.html','404.html',...publicRoutes(base).map(route=>path.posix.join(route.pathname.slice(base.length),'index.html'))];
  for(const file of pages){
    const html=await fs.readFile(new URL(file,root),'utf8');
    assert(html.includes(`<link rel="icon" type="image/svg+xml" href="${base}brand/wasla-favicon.svg"`),file);
    assert(!/property="og:image"|name="twitter:image"|apple-touch-icon|rel="manifest"/.test(html),file);
  }
  const favicon=await fs.readFile(new URL('brand/wasla-favicon.svg',root),'utf8');
  assert(favicon.includes('viewBox="0 0 48 48"'));
});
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
