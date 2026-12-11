# Wasla production assets

The approved Robot/W bilingual light and white inverse lockups and SVG favicon are integrated. See [the current inventory and release review](brand-release.md). The owner approved preserving the supplied SVG colors and trimming only the two lockup viewBoxes. No paths, proportions or fills were changed. Cairo/Inter remain unchanged.

`config/brand-assets.mjs` selects the supplied full lockups, shared by Arabic and English because each contains both outlined names. `ui/brand-view.mjs` omits an extra visible wordmark and uses one localized brand/home link label with decorative image alt text. If a logo registry entry is absent, localized text is the safe fallback.

The SVG favicon uses a Vite base-prefixed public URL in every generated document. Raster favicons, Apple touch icons, 192/512 app icons and Arabic/English social images remain missing. Private Illustrator masters and commercial planning data remain outside production source. The specification below is the outstanding export contract, not permission to generate substitutes.

## Illustrator export specification

Use the located approved Illustrator drawing as the source. Do not substitute a concept raster, auto-trace or generated replacement.

| Export | Required files and geometry | Usage |
| --- | --- | --- |
| Editable master | `wasla-master.ai`, RGB, sRGB IEC61966-2.1; editable shapes and an outlined delivery copy; separate artboards for symbol, Arabic lockup and English lockup | Retain outside public assets |
| Symbol, light surface | `wasla-symbol-light.svg`, square 64 × 64 viewBox, transparent background, tightly aligned geometry with 8 units clear space; approved Navy/Blue/Purple/Cyan fills | `logoLight: {src:'brand/wasla-symbol-light.svg',width:64,height:64}` |
| Symbol, dark surface | `wasla-symbol-dark.svg`, identical geometry, transparent; approved white/reversed version | Same contract in `logoDark` |
| Full lockups | `wasla-lockup-ar-light.svg`, `wasla-lockup-ar-dark.svg`, `wasla-lockup-en-light.svg`, `wasla-lockup-en-dark.svg`; preserve approved proportions, outlined typography, transparent | Separate future full-lockup rendering; do not insert a full lockup beside the current text |
| Monochrome | One-color Navy and White symbol/lockups as SVG, same viewBoxes | Printing and restricted-color contexts |
| Favicon | Simplified approved small-size symbol; SVG plus `.ico` containing 16, 32 and 48 px; PNG 32 × 32 | Test actual browser tabs at 16 px; optically adjust only with designer approval |
| App icons | PNG 180 × 180 (Apple), 192 × 192 and 512 × 512; opaque Ice White background; symbol inside centered 80% safe area | Icon contexts; no PWA/service-worker activation implied |
| Social Arabic | `wasla-social-ar.png`, 1200 × 630, sRGB, opaque; approved Arabic lockup, existing approved tagline only | Arabic OG/Twitter image |
| Social English | `wasla-social-en.png`, 1200 × 630, sRGB, opaque; approved English lockup, existing approved tagline only | English OG/Twitter image |

SVG requirements: SVG 1.1 compatible paths, explicit viewBox, no scripts, event handlers, external links, embedded raster, editor metadata or linked fonts. Preserve curves; flatten unnecessary groups. Target ≤15 KB per symbol and ≤40 KB per lockup. PNG exports: optimized lossless where practical; target ≤250 KB per social image and ≤150 KB per app icon. Do not distort proportions to meet a budget.

Check the symbol at 16, 24, 32 and 48 CSS px on White, Ice White and Navy. Confirm eyes/robot/W geometry stays distinct, edges remain clean and clear space is respected. Supply an owner-approved contact sheet identifying each filename and variant before replacing the fallback. Use accessible image text for standalone images and localized `og:image:alt` descriptions when social metadata is activated.
