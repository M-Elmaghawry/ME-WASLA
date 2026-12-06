# Phase 1A local verification

The site remains vanilla JavaScript/Vite with Arabic as the default and 40 localized public routes. No production deployment is needed to run these checks.

```powershell
npm.cmd ci
npm.cmd run check
npm.cmd test
$env:SITE_URL = 'https://m-elmaghawry.github.io'
$env:SITE_BASE_PATH = '/ME-WASLA/'
npm.cmd run build -- --base /ME-WASLA/
```

`npm ci` uses the existing lockfile; do not update dependency versions to run the tests. On shells without the PowerShell npm execution-policy issue, `npm` can be used instead of `npm.cmd`.

The browser suite requires an already installed Playwright Core module and Chromium-compatible browser. It does not install or download either. If Playwright Core is available in project resolution, no module override is needed. Otherwise, explicitly point to its entry file:

```powershell
$env:PLAYWRIGHT_MODULE = '<absolute-path-to-installed-playwright-core>/index.mjs'
$env:PLAYWRIGHT_BROWSER = 'msedge'
npm.cmd run test:browser -- --base /ME-WASLA/
```

`PLAYWRIGHT_BROWSER` is an optional installed browser channel; omit it when Playwright's default Chromium is already installed. A missing browser/module is reported as **BLOCKED**, with nonzero exit status. The override is a local test dependency, never application configuration.

The suite hosts the existing `dist` output on a random loopback port, models directory redirects and actual 404 status, checks generated metadata/assets/sitemap, then verifies all 40 routes at 375/390/768/1024/1440px. It exercises both language switches, query/hash preservation, untouched preference storage, direct refresh, history, menu/breakpoint/Escape behavior, keyboard focus, modified clicks, inactive forms and preliminary legal pages. It asserts that no POST occurs.

External requests are blocked by default. For an optional visual pass with the real fonts, use `--allow-fonts`; only Google Fonts asset origins are allowed in addition to the local site:

```powershell
npm.cmd run test:browser -- --base /ME-WASLA/ --allow-fonts --output ../audit-output/phase1a-font-results.json --screenshots ../audit-output/phase1a-screenshots-fonts
```

`--output`, `--screenshots`, `--dist`, `--base` and `--widths` allow separate local evidence/output directories. A configured SITE_URL build is required for canonical/sitemap checks. For root hosting, build with both SITE_BASE_PATH and Vite base set to `/`, then test with `--base /`. Keep evidence for the two builds separate.

Results distinguish PASS, FAIL, SKIPPED and BLOCKED. Feature-card detail links are intentionally skipped as a release requirement because their content remains unverified; the suite instead checks that they stay deferred. A full screen-reader/physical-device accessibility audit is not replaced by DOM and keyboard checks. No pricing model, market selector, form receiver, payment or registration service is introduced by this suite.
