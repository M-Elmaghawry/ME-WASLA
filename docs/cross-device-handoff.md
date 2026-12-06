# Wasla sanitized cross-device handoff

Subsequent local pricing update: the owner approved provisional Egyptian monthly display after this sanitized baseline. See [egypt-provisional-pricing.md](egypt-provisional-pricing.md). The immutable pin and clone branch below identify the earlier handoff baseline; the separate local pricing branch is not automatically published, merged or deployed.

Repository: https://github.com/M-Elmaghawry/ME-WASLA

Branch: handoff/wasla-phase2-sanitized

Immutable sanitized implementation commit: [`d6a4ee471fff016cc767b0b0d3f61f58a8ca7f3f`](https://github.com/M-Elmaghawry/ME-WASLA/commit/d6a4ee471fff016cc767b0b0d3f61f58a8ca7f3f). The following documentation commit adds this pin without changing application code. The owner's final publication report records the exact verified remote branch tip, including this handoff document. To reproduce the implementation alone, check out this immutable source commit after cloning.

This branch starts directly from verified public main at e1e19a897e4900e7ee4179ec425bf51295f29ee7. Approved Phase 1A/1B/2 source was transferred through a reviewed manifest and sanitized without importing private development ancestry. Keep the earlier unpublished branches, private commercial records and offline recovery bundle local. The owner's final publication report records the independently verified remote branch tip; git rev-parse HEAD and git ls-remote provide its current exact value.

## Setup on another computer

Vanilla JavaScript/Vite; no framework migration or backend. Use Node 22.12+ or a compatible newer LTS and its bundled npm (the locked Vite engine also accepts Node 20.19+). Keep package-lock.json unchanged. Validation used Node 24.19.0 and npm 11.17.0.

~~~powershell
git clone --single-branch --branch handoff/wasla-phase2-sanitized https://github.com/M-Elmaghawry/ME-WASLA.git ME-WASLA
Set-Location ME-WASLA
git status --short --branch
git rev-parse HEAD
git ls-remote origin refs/heads/handoff/wasla-phase2-sanitized
npm.cmd ci
npm.cmd run dev
~~~

No credentials or production endpoint are needed. Development binds loopback; ordinary forms stay disabled. Use npm instead of npm.cmd on other shells. For later approved development, create a separate local work branch; do not merge this handoff into main as part of setup.

## Portable source and production checks

~~~powershell
npm.cmd run check
npm.cmd test
npm.cmd run test:scope
node scripts/test-phase2-scope.mjs
node scripts/test-source-safety.mjs
$env:SITE_URL = 'https://m-elmaghawry.github.io'
$env:SITE_BASE_PATH = '/ME-WASLA/'
npm.cmd run build -- --base /ME-WASLA/
npm.cmd run test:metadata
npm.cmd run test:publication -- --output ../audit-output/handoff-project-publication.json
~~~

Source scope guards use the reviewed normalized hash manifest; they require no private ancestor commits or private reports. The sanitization/guard migration and synthetic positive controls are documented in publication-sanitization.md. Do not regenerate the manifest to hide an unreviewed change.

## Browser regression checks

Use separately installed Playwright Core and a Chromium-compatible browser. No browser/tooling download is automatic and the application lockfile does not add Playwright. Set PLAYWRIGHT_MODULE to the absolute installed playwright-core/index.mjs path; set PLAYWRIGHT_BROWSER to msedge for installed Microsoft Edge. Missing tooling is BLOCKED/nonzero. Validation used Playwright Core 1.65.1 and Edge.

~~~powershell
# Set PLAYWRIGHT_MODULE to the installed module's absolute index.mjs path first.
$env:PLAYWRIGHT_BROWSER = 'msedge'
npm.cmd run test:browser -- --base /ME-WASLA/ --output ../audit-output/handoff-project-routes.json
npm.cmd run test:mock -- --base /ME-WASLA/ --widths 375,390,768,1024,1440 --output ../audit-output/handoff-project-mock.json --screenshots ../audit-output/handoff-project-mock-screenshots
node scripts/test-phase2-brand.mjs --base /ME-WASLA/ --output ../audit-output/handoff-project-brand.json --screenshots ../audit-output/handoff-project-brand-screenshots
~~~

Repeat the build/metadata/publication/browser/mock/brand checks with SITE_BASE_PATH set to /, all --base values set to /, and separate handoff-root-* output filenames. Then restore SITE_BASE_PATH=/ME-WASLA/ and rebuild with --base /ME-WASLA/. Do not overwrite dist while a suite is still reading it.

For manual fictional examples only, npm.cmd run demo:mock -- --base /ME-WASLA/ starts the existing explicit loopback demo. Use its synthetic-example button and stop with Ctrl+C. Do not enter real personal information. Never upload the separate mock artifact or serve the parent audit-output directory.

## Sanitized handoff baseline status and remaining gates

Phase 1A navigation, bilingual routing, metadata, focus/history, scroll unlocking and inactive actions are retained. Phase 1B has five proposed plans, eight independent regional books, all 40 public prices null, unknown capacities, independent market/plan/language state and isolated synthetic subscription/demo journeys. Phase 2 applies the Navy/Blue/Cyan/Purple/Ice White/White palette with shared semantic tokens, RTL/LTR typography, accessible targets/focus and all 40 routes plus localized 404 styling.

The approved robot/W production assets remain unavailable. The existing symbol is retained; config/brand-assets.mjs has null integration entries. Exact required Illustrator exports are in phase-2-brand-assets.md. Final favicon/app/social artwork remains pending. Legal text remains preliminary; capabilities remain unverified and prices/quotas are not commercially approved. Real intake, backend work, payment, integrations, B2/B3/B4/B5 activation and deployment need separate approval.

Offline browser checks skip two unverified feature-card detail-link requirements, real-font loading and full screen-reader/physical-device review per ordinary suite. Computed contrast, keyboard and layout checks do not certify WCAG, Safari/Firefox, real fonts or field performance. Static CSS/JS budgets and initial offline layout shift are observations, not production Core Web Vitals.

## Deliberately excluded local-private material

Unpublished commercial reference JSON and planning/pricing documents; private website/security audit and completion reports; private audit-output; screenshots and before/after galleries; mock dist trees/receipts; temporary helpers/caches; node_modules and production dist; backend checkout/configuration; credentials, customer data and recovery Git bundles. Their sanitized inventory names/handling rules are in phase-1b-transfer-manifest.md. They are not required to clone/build/test this source. The owner's offline audit retains protected hashes and recovery instructions without printing commercial figures.

The unchanged Pages workflow can create a push run but both jobs skip on this non-default branch. No manual workflow dispatch, merge, deployment, price publication or real-intake activation is part of this handoff.
