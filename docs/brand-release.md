# Wasla local brand integration

Baseline: `604c5f0a849d0a5689b3c43def53ed0c5b31124e`, local `main`. No branch, worktree, push or deployment is part of this release.

## Supplied inventory

All four files are transparent SVG path artwork, with no embedded raster, external fonts, script or opaque background. They have viewBoxes rather than explicit intrinsic width/height attributes. The ratios below follow those viewBoxes; rendered images receive explicit dimensions from the registry.

| File in public/brand | Supplied viewBox | Artwork | Surface / language | Integration |
| --- | --- | --- | --- | --- |
| wasla-favicon.svg | 0 0 48 48 | Robot/W symbol | Light / neutral | Browser SVG favicon; unchanged |
| wasla-icon.svg | 0 0 512 512 | Robot/W symbol | Light / neutral | Preserved and shown in review; not a raster app export |
| wasla-lockup-ar-light.svg | 0 0 2835 2835 | Robot/W plus outlined Arabic and English names | Light / bilingual | Header in both locales |
| wasla-lockup-ar-dark.svg | 0 0 2835 2835 | White Robot/W plus outlined Arabic and English names | Navy/dark / bilingual | Footer in both locales |

Despite their filenames, both lockups contain **وصلة** and **Wasla**. A separate English lockup is not needed for these bilingual placements. No extra visible wordmark is added. The home link has one localized accessible name and the image has empty alt text, avoiding redundant announcements. The shared header also carries the brand when mobile navigation opens. Missing optional logo entries fall back to plain localized brand text.

The owner explicitly approved viewBox-only whitespace trimming. Measured artwork bounds were light `(196.55, 772.44, 2414.93, 1252.79)` and dark `(210.09, 772.44, 2414.84, 1252.79)`. The final viewBoxes are `196 772 2416 1254` and `210 772 2416 1254`, respectively, with outward rounding to preserve every edge. All paths, groups and fills are unchanged. Final ratio: 2416:1254 (about 1.927:1). The header renders at 112 CSS px wide and footer at 150 CSS px wide, with proportional height and reserved layout space. No artwork is stretched or CSS-recolored.

## Palette and absent exports

Exact UI primitives remain Navy `#0B1F66`, Blue `#2563EB`, Cyan `#06D6D0`, Purple `#8B5CF6`, Light Background `#F3F6FF`. Derived contrast, focus, error and surface values remain intact; Cairo/Inter are preserved.

The supplied colored SVGs instead use `#242962`, `#4366B0`, `#49C2C3`, `#7562AB`; the dark lockup uses white `#FFF`. **These do not match the UI primitives.** The owner explicitly approved integrating them unchanged and documenting the difference. This is an accepted artwork/UI distinction, not a claim of matching colors.

Missing: PNG/ICO fallback favicon, Apple touch icon, 192×192 and 512×512 PNG app icons, Arabic and English OG images, and Twitter/X social image exports. No artwork or manifest claims are invented. The existing localized OG text is preserved; image metadata stays absent. The SVG favicon is base-prefixed in root, localized and 404 generated HTML for both `/` and `/ME-WASLA/`.

## Responsive fix and review

The baseline browser suite reproduced 42 failures at 821/850px: 40 English route overflow checks plus two English Egypt-pricing containment checks. The old navigation became desktop at 821px, while its links, disabled login, language control, CTA and flex gaps needed more space (856px document width in the offline baseline).

Header CSS and `mobileLayout` now share a 980px breakpoint. Content grids retain their existing 820px breakpoint. Navigation links and CTA remain available in the menu; desktop navigation remains visible above 980px. No viewport overflow masking was added. Tests include both 980 and 981px as well as every requested width.

The repeatable real-font review command is `node scripts/test-brand-release.mjs`. It accepts `--base`, `--dist` and `--output`, plus the existing `PLAYWRIGHT_MODULE` / `PLAYWRIGHT_BROWSER` environment variables. It loads Cairo/Inter, checks rendered logos and favicon URLs, and writes local screenshots and an HTML gallery. Network access to Google Fonts is required. Each SVG is rendered through an image element so its internal CSS cannot leak into another SVG.

Local review: `.cache/brand-release/review/index.html`; contact sheet: `.cache/brand-release/review/contact-sheet.png`. The gallery includes both locales at 320, 375, 390, 768, 800, 820, 821, 850, 900, 980, 981, 1024 and 1440px, desktop/mobile headers and footers, open menus at 821/850px, light/dark logos, icon/favicon artwork and a comparison with the previous temporary mark. The favicon artwork preview is not a screenshot of browser chrome. Missing social previews are explicitly identified.

Production source excludes the gallery, test outputs, mock builds and private masters. Scope manifests are updated only after reviewing intentional diffs. Catalogs, provisional pricing/disclosures, disabled customer intake/payments/provisioning, legal content, canonical/hreflang rules, backend and workflow remain preserved. Existing screen-reader/physical-device and deferred feature-link skips remain documented by their suites.

This phase prepares a local website release; it does not authorize commercial activation or publication. Remaining optional export gaps and the approved palette distinction are visible above. Detailed counts are in the local JSON results and final handoff.

## Final validation

Final checks: **6708 passed, 0 failed, 6 skipped, 0 blocked**, plus syntax validation of 35 modules. Repeated scope wrappers are counted once. The six skips are the existing two deferred feature-link checks and physical-device/screen-reader audit per deployment base; no overflow test is skipped or suppressed.

| Suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Project route matrix | 2297 | 0 | 3 |
| Root route matrix | 2297 | 0 | 3 |
| Project design | 371 | 0 | 0 |
| Root design | 371 | 0 | 0 |
| Project pricing/mock | 415 | 0 | 0 |
| Root pricing/mock | 415 | 0 | 0 |
| Project publication | 62 | 0 | 0 |
| Root publication | 62 | 0 | 0 |
| Project real-font review | 126 | 0 | 0 |
| Root real-font review | 126 | 0 | 0 |
| Source safety | 67 | 0 | 0 |
| Scope preservation (shared wrappers counted once) | 64 | 0 | 0 |
| Unit/data/route checks | 31 | 0 | 0 |
| Metadata (2 per deployment base) | 4 | 0 | 0 |

Both production builds contain 50 public files; publication scans found no violations. The final `dist/` is the `/ME-WASLA/` build with the existing production origin; the tested root build is preserved locally at `.cache/brand-release/root-dist/`. JSON evidence is summarized in `.cache/brand-release/summary.json`. No push or deployment was performed.

## Changed files

- Runtime: `app.js`, `styles.css`, `index.html`, `config/brand-assets.mjs`, `ui/brand-view.mjs`.
- Approved artwork (viewBox only): `public/brand/wasla-lockup-ar-light.svg`, `public/brand/wasla-lockup-ar-dark.svg`.
- Tests and local output paths: `scripts/test-brand-release.mjs`, `scripts/test-generated-metadata.mjs`, `scripts/test-site-routes.mjs`, `scripts/test-handoff-scope.mjs`, `scripts/test-source-safety.mjs`, `scripts/test-publication-boundary.mjs`, `scripts/fixtures/build-phase1b-mock.mjs`.
- Documentation and reviewed hashes: `README.md`, `docs/phase-2-brand-assets.md`, `docs/brand-release.md`, `config/approved-source-manifest.json`.

Recommendation: ready for local review and a separately authorized website release with the documented optional export gaps. Customer intake, payments and provisioning remain disabled; this is not commercial activation approval.
