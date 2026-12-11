# Wasla production asset dependency

The official names are **وصلة** and **Wasla**. The approved concept is the rounded assistant robot integrated with a geometric W. The owner's private Illustrator master and nine 2835 × 2835 PNG variants have been located and remain preserved outside this source. Production integration is still pending; do not recreate the approved drawing. Validate vector geometry, tight bounds, export profiles and the specifications below before integration. The private brand notes name Metropolis/Kufam; the current site retains Inter/Cairo, with no typography change authorized by cleanup.

Four supplied SVG exports remain unchanged in `public/brand/` at the owner's request. They are copied as static build assets but are not wired into the null registry or metadata. Their fills differ from the approved UI primitives; export/palette review and rendering integration are deferred. Their presence does not establish a complete validated delivery set.

The existing three-bar symbol is retained temporarily. It is not the approved robot/W. No generic robot, generated replacement, auto-trace, screenshot crop, speculative asset URL or new social image is shipped. The retained CSS symbol uses the approved purple accent; the surrounding wordmark uses Navy on light surfaces and White in the footer.

`config/brand-assets.mjs` is the integration registry. All entries remain null. `ui/brand-view.mjs` renders the same fallback symbol in the header, mobile navigation header and footer. Each linked lockup has the localized brand/home accessible name. Future symbol images are decorative (`alt=""`) beside the visible name, with intrinsic dimensions to reserve layout space. Asset paths must be relative to `public/`, with no leading slash, so both hosting bases work.

The current baseline has no favicon, app icon or `og:image`. These remain absent pending approved exports. Existing bilingual social titles/descriptions and site names are preserved. Registry entries for icons/social images are reserved integration points; adding files alone does not activate metadata. That later wiring must include localized static HTML, runtime language changes and both base paths.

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
