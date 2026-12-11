// Populate only with owner-approved production exports. No guessed URLs or crops.
// Logo entries: {src: base-relative path, width: intrinsic width, height: intrinsic height}.
// See docs/phase-2-brand-assets.md for the complete export contract.
export const brandAssets = Object.freeze({
  logoLight: Object.freeze({src: 'brand/wasla-lockup-ar-light.svg', width: 2416, height: 1254, fullLockup: true}),
  logoDark: Object.freeze({src: 'brand/wasla-lockup-ar-dark.svg', width: 2416, height: 1254, fullLockup: true}),
  favicon: Object.freeze({src: 'brand/wasla-favicon.svg', type: 'image/svg+xml'}),
  appIcon: null,
  socialArabic: null,
  socialEnglish: null,
});
