# Phase 1B local verification

Follow [the portable handoff](cross-device-handoff.md) for the current sanitized branch, environment and both-base build/test commands. Keep the existing dependency lockfile. On Windows use npm.cmd where PowerShell blocks npm.ps1.

Run npm.cmd run check, npm.cmd test, npm.cmd run test:scope and node scripts/test-source-safety.mjs. The historical scope command now invokes the reviewed normalized source manifest rather than requiring unpublished ancestor commits, private reports or sibling backend/source checkouts. See [the guard migration](publication-sanitization.md). No behavioral route, data or mock assertion is removed.

The Phase 1A browser suite still checks all 40 routes at 375/390/768/1024/1440px: locale/semantics, metadata, refresh/history, both language switches, menu/breakpoints/Escape/keyboard focus, scroll unlocking, inactive ordinary forms, preliminary legal pages and zero submission requests.

The Phase 1B browser suite builds a separate explicit mock artifact outside the source checkout. It binds loopback and accepts fixed synthetic examples only. It exercises all 40 routes/widths, both subscription/demo journeys, independent market/plan/language state, opt-in preference expiry/storage failure, validation, acknowledgement, no premature receipt, concurrency/replay/lost responses and restricted access. No real lead database, email/calendar/payment or activation exists. Never deploy a mock artifact or serve the parent audit-output directory.

Run build, metadata, publication and ordinary/mock browser suites separately for /ME-WASLA/ and /. Restore project-base output afterward. Use separate evidence filenames for each base as shown in the current handoff. Production scans cover all output files, including metadata/JSON/source maps if present, with synthetic positive/negative controls. Public catalog values remain null/unspecified.

Browser tooling is an already installed Playwright Core module and Chromium-compatible browser; application dependencies do not include it. Set PLAYWRIGHT_MODULE to its absolute index.mjs path and PLAYWRIGHT_BROWSER to msedge when using installed Edge. Missing tooling is BLOCKED/nonzero; no download is automatic. Optional real-font loading uses the existing --allow-fonts route-suite option. Full physical-device, Safari/Firefox, screen-reader/WCAG and real backend/commercial/legal readiness remain unverified by these frontend tests.
