# wts-ui agent notes

Personal, zero-dependency vanilla UI library and design tokens shared across
local-first web UI projects (starting with `gym-obsidian` and the
`news-briefs` Miniflux theme).

## Commands

- Tests: `node --test`
- Browser smoke tests: `npm run test:e2e` (Playwright, headless, Chromium via
  system Edge `channel: "msedge"` and Firefox; devDependency only, reports in
  ignored `playwright-report/`). The config and global setup are CommonJS
  (`playwright.config.cjs`, `e2e/global-setup.cjs`) so Playwright loads them
  with `require` instead of its ESM loader; keep them `.cjs`.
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
  Typography is bundled **Fira Code** (SIL OFL 1.1, `src/fonts/` with
  `OFL.txt`) with programming ligatures via `--wts-font-features`; new UI text
  should inherit it, and code/pre use `--wts-font-mono`. Keep font assets
  self-hosted (no font CDN); `scripts/serve.mjs` sends `.woff2` as
  `font/woff2`, and `sync.mjs` copies `src/fonts/` into targets.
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
  Invalid floating fields turn the border and floating label `--wts-danger`;
  select/autocomplete panels use `gap: 4px` and distinguish selected
  (accent-soft/accent text) from hover/keyboard active (neutral surface).
- Sortable FLIP uses `offsetTop` (not transformed rects) so pointer drag never
  shakes siblings. Destination is chosen only from the pointer and sibling
  midpoints; `_withFlip` excludes the dragged item, which follows the pointer
  through `--wts-sortable-drag-y` (`translate`) so FLIP never fights it. The dock
  notch is 27×22px with the dot inside at `top:-8px`
  and a purple accent lip traced inside the cutout via the dock's radial
  background; never add an inset top highlight to `.wts-dock` itself (it would
  draw a straight rule across the notch). `dock.js` marks the dock with
  `data-wts-has-notch` (not a class) because the MutationObserver watches
  class/aria-current mutations; adding a class inside `updateDockNotch` caused
  an infinite MutationObserver loop. `<wts-select>` provides the styled strict
  select panel; native `.wts-select` stays as fallback. `lightbox.js` ships
  `openLightbox()` / `enhanceLightboxes()` on native `.wts-dialog.wts-lightbox`
  (side panel node supported); `numeric-input.js` exports the shared
  `sanitizeNumericInput()` mask helper; `.wts-stats`/`.wts-stat` (and
  `.wts-stats-ledger`) cover dashboard stat cards. `<wts-calendar>` supports
  `view="YYYY-MM"` and `marked="ISO,ISO"`/`markedDates` with `.is-marked` dots
  and emits `wts-month-change` for prev/next navigation too. Themes live in
  `themes.css` (`dracula` default, `dark`, `light`, `ubuntu`) with
  `setWtsTheme()`/`data-wts-theme`. Geometric classes and `.wts-article`/
  `.wts-prose` cover new visual styles and article UIs. `.wts-switch-geo` is
  the chamfered switch variant; `[data-wts-shape="geometric"]` applies
  chamfered geometric counterparts to all existing components and converts
  every circular element to a polygon (octagon icon buttons/radios/FAB/ring
  button/weather/dropzone/color, diamond or hex dots, hexagonal switches and
  slider track/thumb; FAB action uses `::before` face so its tooltip label is
  not clipped; ring uses a conic polygonal gauge and reads
  `--wts-ring-progress` from the button). Cards/panels/list rows use layered
  `::before`/`::after` polygon outline + fill with `filter: drop-shadow` on the
  host (plain clip-path clips borders and shadows), theme outline via
  `--wts-shape-border`; sidebar panels use side-aware corner cutouts (left
  drawer cuts right corners, right drawer cuts left corners); sortable rows use
  the polygon outline treatment; the dock notch becomes an angular trapezoid
  polygon with `[data-wts-has-notch]`. Topbar **Geométrico** switch /
  `?shape=geometric` in the playground. Playground theme/color swatches become
  polygon octagons too. Floating fields stay unclipped in geometric mode and
  use layered `::before`/`::after` chamfer borders so labels can float above
  the field.
- **Geometric mode is the kit default.** Geometric rules use
  `:root:not([data-wts-shape="rounded"])`; `data-wts-shape="rounded"` on
  `<html>` restores the legacy rounded/circle/pill styles, and
  `data-wts-shape="geometric"` is accepted (same as default). Tests assert the
  `:root:not([data-wts-shape="rounded"])` selector. The playground shape switch
  defaults on (geometric); turning it off sets `rounded`, persisted as
  `rounded|geometric`; legacy stored/query `standard` maps to `rounded`.
  Radio geometric boxes must explicitly set `border-radius: 0` in addition to
  the octagon `clip-path` (base radio specificity sets 50%, which would make
  the intersection a circle). List hover sets the host background transparent
  and tints only the clipped `::after`; calendar selected-day hover uses an
  accent blend (neutral hover applies only to unselected days). Pie chart uses
  a `.wts-pie-chart-canvas` wrapper clipped to an inscribed octagon (the old
  corner-cut octagon polygon already contained the circle, so it had no visible
  effect; Firefox also ignores the clip on outer `<svg>` in some cases).
  Direct-clipped controls draw diagonal theme border segments via
  `background-image` gradient layers at the cut corners; don't add that layer
  to normally transparent elements like calendar days, tabs, options, sidebar
  links or command items (it creates stray slash marks). Octagon elements get
  four corner gradient segments. `wts-infinite-scroll` and `.demo-infinite-item`
  get polygon clips too. Geometric clip polygons carry a **2px outward bleed**
  (e.g. `calc(var(--wts-geo-cut) + 2px) -2px`) so Firefox does not clip 1px
  right/bottom borders at fractional scales; preserve the bleed when editing
  clip shapes. Corner accent gradients on clipped controls must use
  `background-origin: border-box` so diagonal corner segments line up with the
  clipped border edge. `.wts-table-wrap` paints its border with `padding: 1px;
  border-width: 0; box-shadow: inset 0 0 0 1px var(--wts-line)` and keeps its
  corner pseudo overlays at `0` so they never create stray scrollbars. Radio
  check-box state changes are instant (no transition/visibility ghost) and
  borderless octagon icons (`.wts-dropzone-icon`, `.wts-weather-icon`) get a
  geometric border so their corner segments match straight edges. `.wts-chart-bar` gets `rx: 0`
  + chamfered top clip in geometric mode; `.wts-chart-line` hides in favor of
  `.wts-chart-line-geo` (straight segments; hidden in rounded mode); chart
  dots should be `<polygon class="wts-chart-dot" points="...">` diamonds
  (CSS clip-path on SVG circles is unreliable, so `.wts-chart-dot` has
  `clip-path: none`);
  `prepareChart()` and motion draw animation include both line paths. Custom
  color picker (`color-picker.js`, no native OS
  dialog) and date/hour picker fields (`picker.js`, panels appended to body,
  reset/clear closes panel) are new exports; `<wts-calendar clearable>` +
  `reset()` emits `change` + `wts-date-clear`. Sidenav toggle uses a purple
  button with rotated chevron SVG, hides the brand when collapsed and updates
  `aria-label` from `data-expanded-label`/`data-collapsed-label`.
- Sidebar accepts `side="left" | "right"`; the playground demo buttons switch
  the side live. Keep both sides working through existing CSS attribute
  selectors.
- Calendar pickers use custom modal dialogs, not native `<select>`: month
  trigger opens a 4×3 grid of 12 localized months; year trigger starts with 12
  years in a 4×3 grid and lazy-loads 12 previous/next years on scroll edges and
  via top/bottom buttons (`wts-calendar-load-prev/next`). Keep `wts-month-change`
  events and Temporal-based date helpers. New standalone components:
  `<wts-collapse>`, `<wts-pie-chart>`, `.wts-sidenav`, `.wts-popover`,
  `.wts-list`, `.wts-accordion`, `.wts-avatar`, `.wts-btn-group`,
  `.wts-input-group`/`.wts-form-adorn`, `.wts-grid`/`.wts-panel`; their JS
  modules live in `src/components/collapse.js`, `accordion.js`, `sidenav.js`,
  `popover.js`, `scrollspy.js`, `pie-chart.js` and must stay Node-import-safe.
  Accordion `<details>` groups are animated by `accordion.js` (prevents native
  toggle, animates height/opacity, replicates exclusive `name` groups); collapse
  panels animate the same way. Toast corner accents use `--wts-toast-border`
  per type, and `.wts-toast-close` centers its cross with pseudo bars so the
  hover rotation never drifts.
- Locale strings live in `src/i18n.js` for both `pt-BR` and `en-US`; new
  components must add both and refresh on `wts-locale-change` / `locale` attr.
- Floating-label inputs use `.wts-float-field` with an input that has
  `placeholder=" "` so the CSS-only `:placeholder-shown` animation works.
- `<wts-autocomplete>` defaults to free-text autocomplete; `strict` makes it a
  strict combobox. Keep both modes working.
- `scripts/build.mjs` minifier must preserve whitespace before `:` in selectors
  (descendant combinators such as `:root:not([data-wts-shape="rounded"]) :is(...)`
  rely on it); tests reject `rounded"]):is(`. It is the only bundler/minifier: zero dependencies, outputs
  single-line `dist/wts-ui.min.css` and `dist/wts-ui.min.js`, validates the
  bundle, and emits classic `playground/standalone.js` for direct `file://`
  opening (ES modules are CORS-blocked under `file://`). `playground/index.html`
  loads `./standalone.js` with a classic `<script>`; keep it that way and run
  `node scripts/build.mjs` after editing library/playground JS. Tests pass
  `--out <dir>` and expect `wts-ui.playground.js` there instead. Do not commit
  `dist/` or generated `playground/standalone.js`.
- Every JS module must be importable in Node for unit tests: guard
  `HTMLElement` / `customElements` usage.
- All upstream library conversions are original vanilla implementations. Do
  not copy upstream source or add their scripts/installers. MIT-licensed
  inspirations are listed in the README for attribution.
- Never commit `.env`, credentials, `node_modules`, or generated artifacts
  (including `playwright-report/`, which is ignored and pruned after 7 days).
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
