# Wasla — sanitized transfer manifest

Prepared 5 December 2026. Source checkout only is carried by the feature branch. This manifest contains names/handling instructions, not report content, commercial figures, credentials or customer data.

All paths below are relative to the old machine's **sibling `audit-output/`**, outside the Git worktree. They will **not** arrive through clone/fetch. No transfer or publication is automatic. A local detailed SHA-256 inventory can be used to verify owner-approved copies; keep that inventory and private documents out of the public repository.

## Reports requiring private owner review

These documents may include internal commercial references, security observations or operational details. Default handling: retain privately; transfer only after reviewing their contents and choosing an authenticated private channel.

- `WASLA-FULL-WEBSITE-AUDIT-2026-12-05.md`
- `WASLA-PHASE-1-PLANNING-AND-PRICING-2026-12-05.md`
- `WASLA-PRICING-REFERENCE-DRAFT-2026-12-05.json`
- `WASLA-PHASE-1A-COMPLETION-2026-12-05.md`
- `WASLA-REGIONAL-PRICING-MANUAL-REQUEST-HANDOFF-2026-12-05.md`
- `WASLA-PHASE-1B-TECHNICAL-SPECIFICATION-2026-12-05.md`
- `WASLA-PHASE-1B-REGIONAL-PRICING-AND-CONVERSION-UX-2026-12-05.md`
- `WASLA-PHASE-1B-IMPLEMENTATION-BACKLOG-2026-12-05.md`
- `WASLA-PHASE-1B-B1-COMPLETION-2026-12-05.md`
- `WASLA-PHASE-1B-SCREENSHOTS-2026-12-05.md` (its links require the corresponding image directories)

The public source handoff does not substitute for the private design/audit reports. Do not publish the reference dataset or private numeric preview to make historical scripts pass.

## Test evidence: private copy or regenerate

| Evidence group | Files absent from the push |
|---|---|
| Initial audit | `audit-summary.json`, `browser-results.json`, `focused-observations.json`, `live-http.json`, `live-results.json`, `static-results.json`, `source-hashes.json`, `normalized-source-comparison.json` |
| Phase 1 planning | `phase1-preservation.json`, `phase1-pricing-validation.json` |
| Phase 1A | `phase1a-browser-results.json`, `phase1a-final-results.json`, `phase1a-font-results.json`, `phase1a-root-results.json`, `phase1a-preservation-and-regressions.json` |
| Phase 1B | `phase1b-inactive-route-results.json`, `phase1b-root-route-results.json`, `phase1b-mock-browser-results.json`, `phase1b-root-mock-results.json`, `phase1b-publication-results.json`, `phase1b-root-publication-results.json`, `phase1b-preservation.json` |
| Handoff review | `phase1b-push-safety-review-2026-12-05.json`, `phase1b-push-reference-review-2026-12-05.json`, `phase1b-handoff-publication-review-2026-12-05.json`, and any later local transfer/verification records |

Old results are historical evidence, not proof of the new environment. Review HTTP headers/URLs, local paths and security details before sharing any raw artifact. Regenerate B1 browser/isolation evidence using the committed test scripts where possible.

## Screenshots: review before optional private transfer

| Directory | Contents |
|---|---|
| `screenshots/` | Original website audit captures |
| `phase1a-screenshots/`, `phase1a-screenshots-fonts/`, `phase1a-final-screenshots/` | Phase 1A local verification captures |
| `phase1b-public-screenshots/`, `phase1b-root-public-screenshots/` | Ordinary inactive builds, including Pricing/Contact |
| `phase1b-mock-screenshots/`, `phase1b-root-mock-screenshots/` | Synthetic request/demo and Pricing captures, both locales and requested widths |

B1 mock images use synthetic examples; still review the selected files. Preserve directory names for existing screenshot-index links, or regenerate a new index after copying. No screenshots or binary assets are added to Git by this handoff.

## Local helpers and generated files

- Local audit helpers absent from source: `browser-audit.mjs`, `focused-observations.mjs`, `live-audit.mjs`, `static-audit.mjs`, `prepare-phase1-pricing.mjs`, `verify-phase1a-scope.mjs`. Some contain private references; do not publish or run them without inspection. Current B1 tests are already committed under `scripts/`.
- Regenerate rather than transfer: `fixture/`, `phase1b-mock-project-dist/`, `phase1b-mock-root-dist/`, `phase1b-isolation-controls/`, `npm-cache/`.
- The checkout's ignored `node_modules/` and `dist/` are also not pushed. Install/build on the new computer.
- Other local worktrees, their Git administrative metadata, the separate ChatPion backend checkout, private service configuration and environment credentials are not part of this branch. Do not copy secrets into browser configuration.

Do not bulk-copy this directory into `public/`, the source tree or a publicly accessible cloud folder. Missing private artifacts must not be reconstructed with invented prices, legal terms or customer records.
