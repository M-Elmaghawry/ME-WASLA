# وصلة / Wasla

Arabic-first, bilingual marketing website for companies and service providers. Official names: **وصلة** and **Wasla**.

Repository: [M-Elmaghawry/ME-WASLA](https://github.com/M-Elmaghawry/ME-WASLA). Daily development uses the existing canonical checkout and **main** only. Do not create routine clones, worktrees or feature branches. Fetch and inspect remote changes before editing; keep incomplete work local.

## Architecture and public scope

Vanilla JavaScript ES modules and Vite. `app.js` renders the site; `shared/route-paths.mjs` defines 40 Arabic/English URLs: ten page types and ten feature-detail routes per language. Root defaults to Arabic; language switching preserves route, query and fragment. The build generates localized HTML entry points, titles/descriptions, canonical/hreflang, sitemap, robots and a 404 fallback for `/ME-WASLA/` or `/` hosting. Main page content still requires JavaScript.

Public pages cover Home, About, Features, Pricing, Tutorials, Contact, FAQ, Privacy, Terms and Refund. Feature cards describe source-audited candidates under review, **not operational availability**. Messaging, flow building, comments, Instagram, conversations, publishing, SMS, email, commerce and reports require independent runtime verification. Detail pages are placeholders; card links are intentionally deferred. Tutorials have no published lessons. See the [backend audit handoff](docs/backend-audit-handoff.md) for provenance and verification prerequisites.

## Pricing and inactive services

Five stable plan IDs: `start`, `plus`, `work`, `business`, `unlimited`. The last displays **Expanded / الخطة الموسّعة**, not an unlimited entitlement. Approved provisional Egypt monthly prices are **90, 160, 290, 700 and 1,400 EGP**, respectively; final services/prices require a quotation. The seven other market books remain unpriced, without FX or regional fallback. Quotas, fees and tax treatment remain unapproved. The [pricing approval](docs/egypt-provisional-pricing.md) defines the exact display/publication boundary.

Ordinary request fields/submission, demo booking, login, registration, payments and provisioning remain disabled. `config/public-request-config.mjs` has no production endpoint or activation override. Request drafts/retry state remain in current-tab memory; country preference storage is opt-in, expires after 90 days and contains no lead data. Preliminary legal pages are retained. The explicit synthetic mock receiver is loopback-only; it sends no email, creates no real leads and activates no subscription. Never publish a mock artifact or serve its parent evidence directory.

## Identity and remaining work

`ui/brand-tokens.css` owns the approved Navy `#0B1F66`, Blue `#2563EB`, Cyan `#06D6D0`, Purple `#8B5CF6` and Ice `#F3F6FF`, with derived accessible surfaces/text/status colors. Cairo/Inter typography is retained. The approved bilingual Robot/W lockups now render in the header and footer; the SVG favicon is active. Use the [asset specification](docs/phase-2-brand-assets.md) and [integration report](docs/brand-release.md); do not recreate the approved drawing.

Four supplied SVG exports are inventoried in the integration report. With the owner's explicit approval, only the two lockup viewBoxes are trimmed; all drawing paths and colors remain unchanged. The supplied artwork palette differs from the UI primitives and is retained with approval. No missing raster or social artwork is generated.

The English header overflow at **821/850px** is resolved by a dedicated 980px navigation breakpoint, synchronized with menu behavior. Page layout breakpoints remain unchanged. Remaining work includes useful feature/tutorial content, mobile comparison density, JavaScript-dependent marketing content, missing raster/app/social exports, physical-device/screen-reader verification and approved legal/retention details.

Primary conversion target: **book a demo or request an early trial**. Next steps are an approved private receiving service, server validation/abuse controls/idempotency, consent/retention/access rules, notification email with delivery/retry monitoring, synthetic staging acceptance, then separately authorized collection. Backend boot/authentication/tenant isolation/integrations/quotas and demo readiness must be verified before commercial capability claims or activation.

## Build and validation

Use Node 22.12+ or a compatible newer LTS, the existing lockfile and `npm.cmd` on Windows (`npm` on other shells). Browser tooling is separately installed Playwright Core plus Chromium/Chrome/Edge; suites report missing tooling as BLOCKED and do not download it.

```powershell
npm.cmd ci
npm.cmd run check
npm.cmd test
npm.cmd run test:scope
node scripts/test-phase2-scope.mjs
node scripts/test-source-safety.mjs

$env:SITE_URL = 'https://m-elmaghawry.github.io'
$env:SITE_BASE_PATH = '/ME-WASLA/'
npm.cmd run build -- --base /ME-WASLA/
npm.cmd run test:metadata
npm.cmd run test:publication -- --output ../audit-output/current-project-publication.json

# If Playwright Core is not resolvable locally, set PLAYWRIGHT_MODULE to its installed index.mjs.
$env:PLAYWRIGHT_BROWSER = 'msedge'
npm.cmd run test:browser -- --base /ME-WASLA/ --output ../audit-output/current-project-routes.json
npm.cmd run test:mock -- --base /ME-WASLA/ --output ../audit-output/current-project-mock.json --screenshots ../audit-output/current-project-mock-screenshots
node scripts/test-phase2-brand.mjs --base /ME-WASLA/ --output .cache/brand-release/design.json --screenshots .cache/brand-release/design
node scripts/test-brand-release.mjs --base /ME-WASLA/
```

Repeat build/metadata/publication/ordinary/mock/brand checks with `SITE_BASE_PATH=/`, `--base /` and separate `current-root-*` results. Restore the project-base build afterward. Do not overwrite dist while a suite is reading it. Use `--widths 320,375,390,768,800,820,821,850,900,980,981,1024,1440` to cover the original defect and both sides of the new breakpoint. Standard widths are 375/390/768/1024/1440. `--allow-fonts` optionally permits real Google Fonts in the ordinary suite; offline semantic/contrast checks do not certify WCAG or physical-device behavior.

Scope entry points retain all runtime invariants and reviewed normalized hashes in `config/approved-source-manifest.json`. Review intentional source changes before updating only affected entries; never regenerate hashes to conceal drift. The [publication policy](docs/publication-sanitization.md) explains private data/history boundaries. Generated results, screenshots, profiles and mock builds stay in ignored `.cache/brand-release/` or an explicitly selected local output directory. Dependencies, credentials and recovery archives stay outside tracked source.

## Commits and publication

Review staged changes and pass relevant checks before committing locally on main. Never force-push or rewrite published history. A push to main or a manual workflow dispatch can **deploy immediately**: the unchanged Pages workflow builds and deploys but does not run these regression gates. Treat every push/dispatch as an explicit release decision; incomplete work stays unpushed. Cleanup authorizes a local commit only. Preserve private recovery archives; removing a tracked report from the current tree does **not** remove its already published Git history.
