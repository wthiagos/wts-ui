# wts-ui agent notes

Personal, zero-dependency vanilla UI library and design tokens shared across
local-first web UI projects (starting with `gym-obsidian` and the
`news-briefs` Miniflux theme).

## Commands

- Tests: `node --test`
- Build single-line bundles: `node scripts/build.mjs` (or `npm run build`)
- Serve the static playground: `node scripts/serve.mjs` (opens `http://127.0.0.1:4321/playground/`)
- Copy source + minified bundles into a raw static project: `node scripts/sync.mjs <target-dir>`
- Syntax check a file: `node --check <file.js>`

## Architecture rules

- No runtime dependencies. Browser code is plain ES modules and CSS; scripts use
  Node built-ins only. Do not add frameworks; the optional zero-dep build script
  only concatenates/minifies for deployment.
- `src/tokens.css` is the single source of truth for palette, type, spacing,
  radii, shadows, motion, and z-index tokens. Components use `--wts-*` tokens.
- All CSS is external. Never use inline `style=` attributes, inline event
  handlers, or injected `<style>` elements; `gym-obsidian` enforces
  `style-src 'self'` / `script-src 'self'`.
- Components are light DOM custom elements or plain CSS classes. Keep them
  themeable by host apps and usable without a bundler.
- Browser support baseline: current Firefox and Chromium (Baseline 2026;
  calendar uses `Temporal.PlainDate`/`Temporal.Now` instead of `Date`),
  including Android mobile around 360–430px wide (Samsung S24+ as reference),
  with safe-area insets and `prefers-reduced-motion`.
- New UI work uses the latest stable CSS/HTML/JS already established here:
  CSS cascade layers, `@property` for the dock notch, `color-mix`, `clamp`,
  logical properties, `text-wrap: balance/pretty`, native `<dialog>`, custom
  elements, WAAPI/FLIP and `clip-path` ripples, without inline styles.
- Toast stack is 3D (up to 4, newest in front; hover/focus expands with
  `align-items: stretch` and `pointer-events: auto` so gaps don't break hover).
  FAB uses a radial top-left fan, 18px trigger icon and distinct open-state
  color/shadow. Buttons (`.wts-btn`, `.wts-ring-btn`, FAB trigger/actions)
  auto-get the water-drop ripple. Animated check/radio markup uses
  `.wts-check-animated` + `.wts-check-box`; checkbox tick uses clip-path.
- Calendar uses month/year selects to jump; tooltips are viewport-aware
  (`top/bottom/left/right` with flip/clamp) rather than only pseudo-elements;
  dialogs animate both open and close (prefers-reduced-motion respected).
  Code blocks use `.wts-code` + `[data-wts-copy]`; inputs include placeholder,
  password, email, readonly, disabled and invalid states in the playground.
- Sortable FLIP uses `offsetTop` (not transformed rects) so pointer drag never
  shakes siblings. The dock notch is 27×22px with the dot inside at `top:-8px`.
  `<wts-select>` provides the styled strict select panel; native `.wts-select`
  stays as fallback. Themes live in `themes.css` (`dracula` default, `dark`,
  `light`, `ubuntu`) with `setWtsTheme()`/`data-wts-theme`. Geometric classes
  and `.wts-article`/`.wts-prose` cover new visual styles and article UIs.
- Locale strings live in `src/i18n.js` for both `pt-BR` and `en-US`; new
  components must add both and refresh on `wts-locale-change` / `locale` attr.
- Floating-label inputs use `.wts-float-field` with an input that has
  `placeholder=" "` so the CSS-only `:placeholder-shown` animation works.
- `<wts-autocomplete>` defaults to free-text autocomplete; `strict` makes it a
  strict combobox. Keep both modes working.
- `scripts/build.mjs` is the only bundler/minifier: zero dependencies, outputs
  single-line `dist/wts-ui.min.css` and `dist/wts-ui.min.js` and validates the
  bundle. Do not commit `dist/`.
- Every JS module must be importable in Node for unit tests: guard
  `HTMLElement` / `customElements` usage.
- All upstream library conversions are original vanilla implementations. Do
  not copy upstream source or add their scripts/installers. MIT-licensed
  inspirations are listed in the README for attribution.
- Never commit `.env`, credentials, `node_modules`, or generated artifacts.
- Never commit directly to `main` or `master`; work on a topic branch.
  Conventional Commits in English. Never push or open a PR without explicit
  approval.

## Component conventions

- Tags use the `wts-` prefix (`<wts-otp>`, `<wts-carousel>`, ...); CSS classes
  use `wts-` prefixes; exports use `Wts` or camelCase function names.
- Use `aria-*` states and native elements (`button`, `dialog`, `label`, `table`)
  before custom roles.
- Provide translatable labels as attributes (`label`, `prev-label`, etc.) or
  options; do not hardcode visible product copy in a way consumers cannot
  override.
- Icons are inline SVG sized by CSS and centered with flexbox (no baseline
  hacks).
