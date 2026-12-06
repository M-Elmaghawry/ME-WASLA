# Phase 2 local verification

The approved Phase 2 frontend is preserved on the clean sanitized handoff branch. Follow [cross-device-handoff.md](cross-device-handoff.md) for setup, the immutable source pin and both-base commands. Never publish the earlier private development branches or recovery bundle.

Run npm.cmd run check, npm.cmd test, npm.cmd run test:scope, node scripts/test-phase2-scope.mjs and node scripts/test-source-safety.mjs. Both scope entry points use config/approved-source-manifest.json. Every approved frontend, routing, catalog/request, brand, lockfile/workflow and test file is hashed with CRLF normalized to LF. Source inventory and runtime safety invariants are checked too. [publication-sanitization.md](publication-sanitization.md) documents why the historical private ancestor/report checks were replaced and how their preservation intent is retained.

Run the unchanged Phase 1A/1B ordinary/mock browser matrices at 375/390/768/1024/1440px in both Arabic RTL and English LTR, and generated metadata/publication scans, for /ME-WASLA/ and /. Do not build two outputs into dist concurrently. Mock fixtures use separate existing loopback artifacts outside the source checkout.

The Phase 2 brand suite captures all 10 major page types, one representative feature-detail template and 404 in both languages at 375 and 1440px. It checks the approved computed palette, text contrast over solid surfaces and conservatively over gradient stops, 44px button/navigation/filter targets, reflow, bilingual font stacks, Arabic heading spacing, reduced motion, illustration-label separation, offline initial layout stability and compressed CSS/JS budgets. Run node scripts/test-phase2-brand.mjs with --base, --output and --screenshots as shown in the handoff.

Disabled controls and pseudo-elements are excluded from computed contrast. Offline tests block remote fonts; optional --allow-fonts applies only to the ordinary route suite. No physical-device, Safari/Firefox, screen-reader/WCAG certification, Lighthouse or field Core Web Vitals claim is made. Existing unverified feature-card detail links remain explicitly skipped. Exact regenerated results belong in local evidence; old results do not verify a new computer.

Evidence, screenshots, mock outputs and private recovery files are outside the source worktree/public build. Never serve the parent audit-output directory or copy private references into public/ to make a guard pass.
