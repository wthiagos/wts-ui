# wts-ui

Personal, zero-dependency vanilla UI kit and design tokens shared across my
local-first projects (starting with [gym-obsidian](../gym-obsidian) and the
[news-briefs](../news-briefs) Miniflux theme).

- **No runtime dependencies**, no framework, no build step.
- **Plain ES modules + external CSS**, with light DOM custom elements (`<wts-*>`).
- **Dracula tokens first**, easy to theme through `--wts-*` custom properties.
- **Bundled Fira Code** (SIL OFL 1.1) with programming ligatures enabled,
  self-hosted as small WOFF2 subsets (no font CDN requests).
- **pt-BR + en-US** built in for every component label and ARIA string.
- **CSP and Trusted Types friendly**: no inline styles, inline event handlers or
  HTML sinks such as `innerHTML`, so it works with `style-src 'self'`,
  `script-src 'self'` and `require-trusted-types-for 'script'`.
- **Playground** in [`playground/`](./playground/index.html) showing every
  component with a PT / EN switch. Open it via `node scripts/serve.mjs`, or
  directly from the filesystem (`file://`) after `node scripts/build.mjs` —
  the generated classic `playground/standalone.js` avoids the browser CORS
  block on ES modules under `file://`.

## Quick start

```sh
node scripts/build.mjs   # also emits playground/standalone.js for file:// use
node scripts/serve.mjs
# -> http://127.0.0.1:4321/playground/
```

The local server binds to `127.0.0.1` only and sends a strict CSP, `nosniff`,
`DENY` framing, no-referrer and permissions headers. `--port` is not needed —
set `PORT` if 4321 is busy.

### Build (single-line production bundles)

```sh
node scripts/build.mjs   # or: npm run build
```

Produces single-line files in `dist/` plus a classic playground bundle:

- `dist/wts-ui.min.css` — all stylesheets concatenated and minified.
- `dist/wts-ui.min.js` — all modules bundled into one self-contained ES module
  (registers every custom element and exports the public helpers).
- `playground/standalone.js` — classic IIFE bundle with all components plus the
  playground script; `playground/index.html` loads it with a normal `<script>`
  so opening the HTML directly from disk works in Firefox and Chromium (ES
  modules are blocked by CORS under `file://`). `node scripts/build.mjs --out
  <dir>` writes `wts-ui.playground.js` into `<dir>` instead.

Use them directly in a raw static project:

```html
<link rel="stylesheet" href="/vendor/wts-ui/wts-ui.min.css">
<script type="module" src="/vendor/wts-ui/wts-ui.min.js"></script>
```

Or import named helpers from the single bundle:

```js
import { toast, setWtsLocale } from '/vendor/wts-ui/wts-ui.min.js';
```

`sync.mjs` runs the build automatically and copies both bundles next to the
source tree.

#### Gzipped size

Measured from the current build (`node scripts/build.mjs` prints the live gzip
sizes on every run):

| Asset | Minified | Gzip | Brotli |
|---|---|---|---|
| `dist/wts-ui.min.css` | 133.4 KiB | 20.2 KiB | 16.5 KiB |
| `dist/wts-ui.min.js` | 177.7 KiB | 36.5 KiB | 29.6 KiB |
| **CSS + JS** | **311.1 KiB** | **56.7 KiB** | **46.1 KiB** |
| Fira Code WOFF2 subsets (`src/fonts/`) | 48.4 KiB | — (already compressed) | — |
| **Full runtime (CSS + JS + fonts)** | **359.5 KiB** | **≈ 105 KiB** | — |

The generated `playground/standalone.js` (playground only, not shipped to
consumers) is 47.9 KiB gzipped.

### Tests

```sh
node --test
```

Tests use Node built-ins only (`node:test`, `node:assert/strict`), check pure
utilities, locale strings, static CSP rules, CSS balance, package exports, and
the sync and build scripts (including importing the minified bundle).

Browser smoke tests use `@playwright/test` as the only devDependency (the kit
keeps zero runtime dependencies). They run headless by default against the
playground built from `src/` and cover `wts-select` (dropdown, keyboard and
touch scrolling), `wts-autocomplete` (filtering, strict mode) and the date/hour
pickers:

```sh
npm install
npx playwright install firefox   # Chromium runs on system Edge via channel msedge
npm run test:e2e
```

Reports, traces and on-demand deterministic screenshots go to the ignored
`playwright-report/` folder and are pruned after 7 days. Screenshots are never
committed.

### Sync into a raw static project

For projects that cannot or should not install npm packages (for example
`gym-obsidian`, which keeps zero runtime dependencies):

```sh
node scripts/sync.mjs ../gym-obsidian/public/vendor/wts-ui
```

The target receives the readable `src` tree (including `src/fonts/`), plus
single-line `wts-ui.min.css` and `wts-ui.min.js`. Keep the `fonts/` folder next
to the CSS files so the relative `url("./fonts/…")` font loads work. Minimal
production usage:

```html
<link rel="stylesheet" href="/vendor/wts-ui/wts-ui.min.css">
<script type="module" src="/vendor/wts-ui/wts-ui.min.js"></script>
```

Or use the readable source entry:

```html
<link rel="stylesheet" href="/vendor/wts-ui/wts-ui.css">
<script type="module" src="/vendor/wts-ui/register.js"></script>
```

Import a single helper when needed:

```js
import { toast } from '/vendor/wts-ui/components/toast.js';
toast('Sessão registrada.');
```

Remember to add every served file to the consuming project's static allow-list
and service-worker shell when it has one (`gym-obsidian`: `src/app.js` `STATIC`
and `public/sw.js` `SHELL`).

### Use as a package

The repo is an npm-compatible package named `wts-ui` (`"private": true`, so
it will not be published accidentally). Use a local path, `npm pack`, a pinned
git dependency, or a private registry later:

```js
import 'wts-ui/wts-ui.css';
import { toast, setWtsLocale } from 'wts-ui';

setWtsLocale('en-US');
toast('Saved', { type: 'success' });
```

Or import only what you need via the `exports` map:

```js
import { WtsOtpInput } from 'wts-ui/otp';
import { formatNumber } from 'wts-ui/number-flow';
import { setWtsLocale } from 'wts-ui/i18n';
```

| Export | Contents |
|---|---|
| `wts-ui` | Registers all elements and re-exports helpers |
| `wts-ui/register` | Side-effect registration only |
| `wts-ui/wts-ui.css` | Entry CSS (layered `@import`s of tokens/base/components/motion) |
| `wts-ui/tokens.css`, `base.css`, `components.css`, `motion.css` | Individual stylesheets |
| `wts-ui/toast` | `toast()` |
| `wts-ui/dialog` | `openDialog()`, `closeDialog()`, declarative `data-wts-dialog-*` |
| `wts-ui/sidebar` | `<wts-sidebar>` |
| `wts-ui/fab` | `<wts-fab>` |
| `wts-ui/command-palette` | `<wts-command-palette>` + `filterCommandItems()` |
| `wts-ui/autocomplete` | `<wts-autocomplete>` + filtering helpers |
| `wts-ui/select` | `<wts-select>` styled single-select combobox |
| `wts-ui/theme` | `setWtsTheme()`, `getWtsTheme()`, `WTS_THEMES` |
| `wts-ui/dock` | `enhanceDocks()`, `updateDockNotch()` for `.wts-dock` |
| `wts-ui/tooltip` | `enhanceTooltips()`, `computeTooltipPosition()` |
| `wts-ui/tabs` | `enhanceTabs()` for `.wts-tabs` / `.wts-tab` |
| `wts-ui/quantity` | `stepQuantity()`, `enhanceQuantities()` |
| `wts-ui/infinite-scroll` | `<wts-infinite-scroll>` (`addItems()`, `setLoading()`, `setComplete()`) |
| `wts-ui/copy` | `copyCode()` for `.wts-code` copy buttons |
| `wts-ui/ripple` | `createRipple()`, `getRippleGeometry()` (auto-bound on `.wts-btn`/FAB/ring) |
| `wts-ui/lightbox` | `openLightbox()`, `closeLightbox()`, `enhanceLightboxes()` |
| `wts-ui/numeric-input` | `sanitizeNumericInput(raw, decimals, maxIntDigits)` / options object |
| `wts-ui/accordion` | `enhanceAccordion()`, `enhanceAccordions()` for animated `.wts-accordion-item` details |
| `wts-ui/collapse` | `<wts-collapse heading="…" open>` + `WtsCollapse` (animated panel) |
| `wts-ui/sidenav` | `enhanceSidenavs()`, `toggleSidenav()` for fixed `.wts-sidenav` |
| `wts-ui/popover` | `enhancePopovers()`, `openPopover()`, `closePopover()`, `togglePopover()` |
| `wts-ui/scrollspy` | `enhanceScrollspy()` for `.wts-scrollspy` |
| `wts-ui/pie-chart` | `<wts-pie-chart>` + `normalizePieSegments()`, `pieSlicePath()` |
| `wts-ui/color-picker` | `<wts-color-picker>` + hex/RGB/HSV helpers |
| `wts-ui/picker` | `<wts-date-picker>`, `<wts-hour-picker>`, `normalizeHourValue()`, `formatPickerDate()` |
| `wts-ui/otp` | `<wts-otp>` + `sanitizeOtp()` |
| `wts-ui/number-flow` | `<wts-number-flow>` + `formatNumber()` |
| `wts-ui/carousel` | `<wts-carousel>` |
| `wts-ui/sortable` | `<wts-sortable>` |
| `wts-ui/calendar` | `<wts-calendar>` + date/view/marked-day helpers |
| `wts-ui/dropzone` | `<wts-dropzone>` + `formatBytes()` |
| `wts-ui/table` | `enhanceTable()`, `compareCells()` |
| `wts-ui/chart` | `prepareChart()`, `replayChart()` |
| `wts-ui/i18n` | `setWtsLocale()`, `resolveLocale()`, `translate()`, ... |

## Components

### Foundations
- `src/tokens.css`: Dracula palette, spacing (4px rhythm), radii, shadows,
  type scale, motion durations/easings, z-index and safe-area-aware bottom
  offsets. It also defines the bundled **Fira Code** `@font-face` subsets
  (`src/fonts/FiraCode-latin*.woff2`, weights 300–700, `font-display: swap`)
  and `--wts-font-features: "calt" 1, "liga" 1`; UI, display and mono all use
  Fira Code with contextual/common ligatures enabled. License:
  `src/fonts/OFL.txt` (SIL OFL 1.1).
- `src/base.css`: box sizing, focus-visible, selection, headings, utilities,
  inline SVG `.wts-icon`.
- `src/motion.css`: page/card entrance, lift, press, toast/dialog/dock/chart
  animations — all disabled or shortened via `prefers-reduced-motion`.
- Modern CSS used with broad current-browser support: cascade layers,
  `color-mix()`, `clamp()`, logical properties (`margin-inline`), `text-wrap:
  balance/pretty`, `:focus-visible`, `@supports` fallbacks for
  `backdrop-filter`, and `prefers-reduced-transparency` / `prefers-contrast`.

### Shell & navigation
- **Glass topbar** (`wts-topbar`): sticky translucent header, blur with solid
  fallback, flexbox, icons centered both axes.
- **Curved floating dock** (`wts-dock`): bottom glass pill with a deep
  **concave notch cut into the dock surface itself** under the active item
  (`27×22px` radii, close to a circular scoop), plus a small dot sitting inside
  the notch above the icon with clear spacing (`aria-current="page"` or
  `.is-active`). A purple accent lip traces the curve just inside the cutout
  (no straight rule across the opening). `src/components/dock.js` measures the
  active item, sets `--wts-notch-x` and marks the dock with
  `data-wts-has-notch` (a data attribute rather than a class so the class/aria
  MutationObserver does not retrigger itself); the registered `@property` lets
  the cutout and lip slide smoothly between items. In geometric mode the
  notch becomes an angular trapezoid polygon with a theme-colored outline.
  Without JS it stays a clean pill. Use it for 3–5 primary destinations.
  Hovering any dock item wiggles its icon and adds an accent drop-shadow.
- **Sidebar / drawer** (`<wts-sidebar>`): left/right drawer with backdrop, Esc
  close, focus trap, focus restore and scroll lock — for complex menus. In
  geometric mode each side gets its own polygon border (right side cuts its
  left corners, left side cuts its right corners).
- **Expandable FAB** (`<wts-fab>`): floating action button with a smaller
  18px icon that expands child actions in a **radial fan around the trigger**
  (top-left arc). The trigger changes color, border and glow shadow when open,
  and has a pressed state; actions stagger in and can show labels.
- **Tooltip** (`.wts-tip[data-tip]`): viewport-aware floating tooltip via JS,
  supporting **top, bottom, left and right** (`data-tip-pos`, or `.wts-tip-below`),
  automatic flip/clamp near screen edges, arrow-free text card, hover + keyboard
  focus + Escape close, and a CSS-only fallback when JS is unavailable.
- **Icon hover motion**: every interactive component with an icon (`.wts-btn`,
  `.wts-btn-geo`, FAB, sidebar links, tabs, command/select items, carousel,
  dock, quantity buttons) wiggles its icon slightly on hover and adds an accent
  drop-shadow; respects `prefers-reduced-motion`.

### Feedback & containers
- **Toast** (`toast()`): Sonner-style **3D stack** — newer toasts sit in front,
  older ones recede upward with reduced scale/opacity behind it (up to 4).
  Hover or keyboard focus expands the stack into a readable column. Includes
  info/success/danger types, auto-dismiss, a centered close icon, ARIA live
  host and motion-safe enter/leave animations. Geometric corner accents follow
  each toast type's border color.
- **Dialog** (`dialog.wts-dialog`): native `<dialog>` with backdrop click close,
  Esc, declarative open/close triggers, and **animated open + close**
  (dialog + backdrop; respects `prefers-reduced-motion`).
- **Lightbox** (`openLightbox()` / `[data-wts-lightbox]`): native-dialog media
  preview with title, caption, optional side panel node, backdrop/Esc close,
  localized close label and `enhanceLightboxes()` delegation. `dialog.wts-lightbox`
  reuses the dialog theme and geometric border.
- **Command palette** (`<wts-command-palette>`): cmdk-style search with
  grouped results, keyboard navigation, Ctrl/Cmd+K shortcut, accessible
  combobox/listbox attributes.
- **Button, field, select, textarea, checkbox/radio, badge, chip, card,
  empty state, stat cards** (`.wts-*` classes) with disabled, busy and focus
  states. Stat cards use `.wts-stats` + `.wts-stat` with
  `.wts-stat-value` / `.wts-stat-label`, plus `.wts-stats-ledger` for dense
  dashboard summaries (auto-fit columns wrap inside narrow cards without
  clipping values) and `.is-lead` for the primary figure.
- **Numeric input sanitizer** (`sanitizeNumericInput()`): enforces decimal
  places (comma or dot), optional integer digit limits and optional leading
  minus for form inputs; shared by host apps instead of reimplementing masks.
- **Button ripple**: clicking `.wts-btn`, the FAB trigger or a FAB action plays
  a “drop of water” ripple inside the button using WAAPI + `clip-path` — no
  inline styles, clipped to the rounded shape without hiding tooltips.
- **Animated checkbox/radio**: `.wts-check.wts-check-animated` with a
  `.wts-check-box` indicator after the input. Checking draws a clip-path tick
  or radio dot with a springy scale animation (plus indeterminate dash); press
  scales down; focus-visible ring and disabled states are preserved. Plain
  `.wts-check` remains available for native controls.
- **Button shapes/states**: default pill, `.wts-btn-rounded` (10px),
  `.wts-btn-sharp` (4px), `.wts-btn-soft`, `.wts-btn-outline`, `.wts-btn-lg`,
  `.wts-btn-xs` (compact mono), `.wts-btn-link` (text-only teal),
  `.wts-btn-block`, animated disabled/opacity transitions, `aria-busy` spinner,
  buttons with `.wts-badge`, and `.wts-ring-btn` (battery/percentage ring).

```html
<label class="wts-check wts-check-animated">
  <input class="wts-check-input" type="checkbox" checked>
  <span class="wts-check-box" aria-hidden="true"></span>
  <span>Ativo</span>
</label>
```

### Additional components and patterns
- **Switch** (`.wts-switch` + `.wts-switch-track`): animated toggle with
  checked/disabled/focus states; add `.wts-switch-geo` for a chamfered
  geometric track/thumb variant.
- **Progress** (`progress.wts-progress`, `.wts-progress-dots`): native animated
  progress bar and dot step indicator.
- **Breadcrumb** (`.wts-breadcrumb`): accessible ordered list trail.
- **Range slider** (`input.wts-range`) and **color picker** (`.wts-color-field`
  + `input.wts-color`), styled for Firefox/Chromium with disabled/focus states.
- **Tabs** (`.wts-tabs` + `.wts-tabs-line`): pill or underline tabs with
  `enhanceTabs()`, keyboard Arrow/Home/End navigation, disabled tabs and
  `wts-tab-change` event.
- **Quantity selector** (`.wts-quantity`, `data-wts-qty`): min/max clamp,
  input/change events and disabled buttons at bounds.
- **Weather widget** (`.wts-weather`): temperature, condition, wind/rain/humidity
  metric tiles (display-only pattern; no network).
- **Code block** (`.wts-code` + copy button `data-wts-copy`): header, scrollable
  `<pre><code>`, clipboard copy with “Copied” feedback.
- **Glass cards** (`.wts-card.wts-card-glass` / `.wts-glass-card`): translucent
  blur layer matching the topbar, with solid fallback and reduced-transparency
  support.
- **Loading**: `.wts-skeleton` shimmer, `.wts-spinner`, and
  `<wts-infinite-scroll>` (`wts-load-more`, `addItems()`, `setLoading()`,
  `setComplete()`, `refresh()`) for local/scroll-based lazy feeds.
- **Input states**: default, filled, placeholder, password/email types,
  `readonly`, `disabled`, `aria-invalid="true"` + `.wts-field-message.is-error`,
  floating-label focus/filled/autofill states, and `:has()` reinforcement in
  addition to the sibling selectors. Invalid fields turn both the border and
  floating label to `--wts-danger` (also while focused). The playground
  demonstrates them all as floating-label fields.
- **Styled select** (`<wts-select>`): custom single-select combobox replacing
  native dropdown chrome. Reads `<option>` children or `items`; renders a
  themed trigger, animated glass panel, check mark on selected item, keyboard
  navigation and `change` / `wts-select` events. Options are spaced with a
  4px panel gap; hover/active uses a neutral surface while the selected option
  keeps the tinted accent background + purple text/check (and a brighter tint
  when hovered/focused). It is strict by design (only list values) while
  `<wts-autocomplete>` stays free-text by default.
- **Themes** (`src/themes.css`, `src/theme.js`): switch between **Dracula**
  (default), a neutral **dark** theme, a **light/white** theme and **Ubuntu
  dark** via `setWtsTheme('dark' | 'light' | 'ubuntu' | 'dracula')` or
  `data-wts-theme` on `<html>`. Playground has a 4-swatch switcher with
  persistence (and `?theme=light` support).
- **Geometric variants (default)**: chamfered `.wts-btn-geo` buttons, `.wts-geo-field` /
  `.wts-geo-input` polygon inputs, `.wts-geo-chip`, an arrow-ribbon
  `.wts-geo-ribbon` / `.wts-geo-segment` set for Powerline-like status/progress
  strips, and `.wts-switch-geo` for a hexagonal-track/octagonal-thumb switch.
  **Geometric mode is the default** for the whole kit: all geometric rules are
  scoped with `:root:not([data-wts-shape="rounded"])`. Set
  `data-wts-shape="rounded"` on `<html>` (or turn off the playground topbar
  **Geométrico** switch / use `?shape=rounded`) to restore the former rounded
  circles and pills; `?shape=geometric` and the default remain polygonal.
  Every existing component has a polygon counterpart — buttons,
  inputs/textareas/floating fields (via layered
  unclipped pseudo borders), selects/panels, cards, tabs, badges, calendar,
  toast, dialog, dock, sidebar, dropzone, progress, tooltip, carousel, tables,
  article/prose and FAB/ring controls. **Everything circular becomes a
  polygon**: octagons for icon buttons, FAB trigger/actions, radio buttons
  (with inner diamond, `border-radius: 0`), weather/dropzone icons, colour
  swatches, color picker trigger and ring button (with a conic polygon gauge);
  diamond/honeycomb dots for carousel, progress, dock and badge indicators;
  hexagonal tracks for switches and the range slider; polygon theme and
  colour-token swatches in the playground; octagonal pie chart canvas and
  legend swatches; polygon calendar dialogs/options, side navigation, popover,
  accordion/collapse, list rows and sortable rows.
- **Card and control cut borders**: cards/panels/list rows use layered
  `::before`/`::after` polygon outline + fill and `filter: drop-shadow()` on
  the host (plain clip-path clips box-shadow and borders), with the theme-tinted
  `--wts-shape-border`. Direct-clipped controls (buttons, inputs, selects,
  calendar buttons/options, tabs container, badges/chips, code/table/toast,
  picker fields, etc.) draw diagonal theme-coloured border segments in the
  clip-path cut corners using background gradients, complementing their normal
  straight borders; octagonal shapes get four corner segments. Calendar days
  only show diagonal borders when a visible hover/selected fill is present.
  In geometric mode the dock notch becomes an angular trapezoid polygon with a
  theme-coloured outline; sidebar panels use side-aware polygon corners (left
  drawer cuts right corners, right drawer cuts left corners); the calendar
  selected-day hover uses a brighter accent blend instead of the neutral hover
  surface; list-row hover fills the clipped `::after` polygon (not a rectangle);
  and the pie chart clips its canvas to an inscribed octagon so the silhouette
  is visibly polygonal. Standard (rounded) mode keeps the original circles and
  pills; set `data-wts-shape="rounded"` on `<html>`. **Chart**: in geometric
  mode bars lose `rx` and get chamfered top corners via clip-path, chart dots
  should be `<polygon class="wts-chart-dot" points="...">` diamond markers
  (circle elements do not reliably honor CSS clipping), and the smooth curve is
  hidden in favour of the straight-segment `.wts-chart-line-geo` path (rounded
  mode shows `.wts-chart-line` and hides the geo path). Geometric clip polygons
  include a 2px outward bleed so Firefox never clips straight right/bottom
  borders or box edges at fractional scales. Corner accent gradients use
  `background-origin: border-box` so diagonal segments sit exactly on the
  clipped border edge across buttons, inputs, badges, chips and tables.
- **Custom color picker** (`<wts-color-picker value="#bd93f9" name="accent" label="Accent">`):
  inline swatch trigger opening a themed fixed panel with saturation/value
  area (pointer + arrow keys), hue slider, hex input, 8 quick presets and close
  button. No native OS color dialog; emits `input`/`change`/`wts-color-change`,
  keeps a hidden named input and exposes color conversion helpers.
- **Date picker** (`<wts-date-picker name="date" label="Date" clearable>`): field
  with trigger and clear button; opens a fixed panel with `<wts-calendar>`,
  Today/Clear/Close actions, min/max forwarding, localized display and
  `change`/`wts-date-change`/`wts-date-clear` events. Clearing resets the
  calendar selection/view to today and closes the panel.
- **Hour picker** (`<wts-hour-picker name="hour" label="Hour" clearable>`): field
  with a 24-hour polygon grid (6×4 desktop, 4×6 mobile), selected state,
  clear/reset, hidden input and `change`/`wts-hour-change`/`wts-hour-clear`.
- **Calendar reset**: `<wts-calendar clearable>` shows a header clear `×`
  button; `reset()` clears selection, returns the view to today and emits
  `change` + `wts-date-clear`.
- **Article component**: `.wts-article` card (media, badges, meta, title,
  excerpt, footer/actions), `.wts-article-compact` row variant,
  `.wts-article-list` stack, plus `.wts-prose` reader typography for article
  bodies (headings, links, quotes, lists, code, hr). Designed for news feeds
  like `news-briefs`.
- **Containers, grid and panels**: `.wts-container` (max-width gutter wrapper),
  `.wts-section`, `.wts-grid` (responsive auto-fit), `.wts-grid-2/3/4` and
  `.wts-grid-span-*`, plus `.wts-panel` / `.wts-panel-head` / `.wts-panel-title`.
- **Input group and form adornments**: `.wts-input-group` joins inputs,
  selects, `.wts-input-group-addon` labels and buttons with merged radii; wrap
  an input in `.wts-form-adorn` with `.wts-form-adorn-prefix` or
  `.wts-form-adorn-suffix` for inline icons/text.
- **Button group** (`.wts-btn-group`, `.wts-btn-group-vertical`): joined
  buttons with `aria-pressed="true"` active state.
- **Chips**: `.wts-chip`, `.wts-chip-row`, clickable `.wts-chip-toggle`
  (`aria-pressed`), removable `.wts-chip-remove`.
- **Avatar** (`.wts-avatar` + `-sm/-lg/-xl`, `.wts-avatar-status` with
  `.is-away/.is-busy/.is-offline`, `.wts-avatar-group` overlap stack).
- **Accordion** (`.wts-accordion`, `.wts-accordion-item` on native
  `<details>`/`<summary>` with `.wts-accordion-trigger` and
  `.wts-accordion-panel`); `enhanceAccordion()` animates open/close height and
  replicates exclusive `<details name="…">` groups so closing items animate too.
- **Collapse** (`<wts-collapse heading="…" open>`): custom element with an
  accessible trigger button, `aria-expanded`, hidden panel, `open` property,
  animated height open/close, `wts-collapse-change` event and localized heading
  fallback.
- **Popover** (`.wts-popover` + `[data-wts-popover-toggle="id"]`): fixed
  viewport-aware panel (`computeTooltipPosition`), click toggle, outside-click
  and Escape close, focus transfer, `aria-expanded`/`aria-controls` wiring.
- **Scrollspy** (`.wts-scrollspy` or `[data-wts-scrollspy]` with `#section`
  links, including `.wts-sidenav` rails): rAF-throttled scroll
  tracking sets `aria-current="location"` on the active link and emits
  `wts-scrollspy-change`.
- **Fixed side navigation** (`.wts-sidenav`): fixed left rail with brand,
  toggle and icon+label items (the playground adds a grouped, scrollspy-linked
  instance via `[data-wts-scrollspy]`); `.is-collapsed` shrinks to the icon-only width
  (`--wts-sidenav-collapsed: 68px`) with labels/badges hidden. Driven by
  `toggleSidenav()`/`[data-wts-sidenav-toggle]` plus `enhanceSidenavs()`.
- **List** (`.wts-list`, `.wts-list-item`, `.wts-list-item-icon`,
  `.wts-list-item-content`, `.wts-list-item-title`, `.wts-list-item-meta`,
  `.wts-list-item-end`): works with anchors or buttons; supports
  `aria-current="true"`/`.is-active`.
- **Pie chart** (`<wts-pie-chart>`): accessible SVG pie with `<title>` per
  slice and legend; set `segments = [{ label, value, color? }]`, optional
  `label` aria text, localized fallback label; helpers
  `normalizePieSegments()` and `pieSlicePath()`.
- **Floating-label input** (`.wts-float-field`): CSS-only notch animation —
  label starts centered and floats to cut the top border on focus or when
  filled. Wrap an input and label with `placeholder=" "` (required for the
  `:placeholder-shown` selector). Set `--wts-float-bg` to the surface behind
  the field (defaults to `--wts-surface`; override to `--wts-bg` on a page).

```html
<label class="wts-float-field">
  <input class="wts-input" type="text" placeholder=" " aria-label="Password">
  <span class="wts-float-label">Password</span>
</label>
```

### Inputs & data
- **Autocomplete** (`<wts-autocomplete>`): floating-label input with a
  suggestions listbox, accent-insensitive filtering, keyboard navigation and
  click/touch selection. The default mode is a **free-text autocomplete**
  (typed values that are not in the list remain valid). Add the `strict`
  attribute for a **strict combobox** that only accepts list items and emits
  `wts-invalid` (clearing the field) otherwise. Items can be strings or
  `{ value, label, hint }`; listen to `wts-select`; selection happens only via
  keyboard or pointer. Selection plays a small confirmation pulse on the field
  and the panel animates in; accent-insensitive matching and keyboard focus
  continue to work. This matches the preference to use autocomplete by
  default and strict combobox only when the value must come from a fixed list.

```html
<wts-autocomplete id="exercise" name="exercise" label="Exercício"></wts-autocomplete>
<script type="module">
  const el = document.querySelector('#exercise');
  el.items = [
    { value: 'supino', label: 'Supino reto', hint: 'Peito' },
    { value: 'remada', label: 'Remada curvada', hint: 'Costas' },
  ];
  // Optional strict combobox:
  // el.setAttribute('strict', '');
</script>
```
- **OTP input** (`<wts-otp>`): auto-advance, paste, arrow/backspace navigation,
  hidden form value, `wts-complete` event.
- **Number flow** (`<wts-number-flow>`): requestAnimationFrame counter using
  `Intl.NumberFormat`, tabular numerals, reduced-motion aware.
- **Calendar** (`<wts-calendar>`): dependency-free month grid with custom
  **month and year picker dialogs**. The month trigger opens a **4×3** grid of
  the 12 localized months; the year trigger starts with **12 years** in a 4×3
  grid and lazy-loads 12 previous/next years when scrolling to the edges or
  using the “12 previous/next years” buttons. Prev/next month buttons, min/max
  disabled days, keyboard-friendly day buttons, `change`/`wts-date-select` and
  `wts-month-change` all remain. `view="YYYY-MM"` sets the initial displayed
  month without selecting a day; `marked="2026-12-02,2026-12-10"` (or the
  `markedDates` array/Set property) marks days with a dot plus
  `data-wts-calendar-marked` and `.is-marked`, for activity calendars and
  dashboards. Uses the modern **Temporal API**
  (`Temporal.PlainDate`, `Temporal.Now`) instead of `Date`; requires Baseline
  2026 browsers / Node 26. Helpers:
  `toIsoDate()`, `parseIsoDate()` (returns `Temporal.PlainDate | null`),
  `buildMonthMatrix(year, month1to12, firstDay)`, `parseViewMonth()`,
  `parseMarkedDates()`.
- **Dropzone** (`<wts-dropzone>`): click/drag-drop file picker, file list with
  formatted sizes, `wts-files` event, no upload/network behavior.
- **Sortable list** (`<wts-sortable>`): pointer/touch drag handle plus
  ArrowUp/Down/Home/End keyboard reordering, `wts-reorder` event. The dragged
  item follows the pointer, while reorders use FLIP animations (WAAPI,
  `wts-sortable-flip`) so only siblings glide into place during drag and
  keyboard moves.
- **Table** (`table.wts-table`): responsive scroll wrap, sticky header, numeric
  cells, and optional sortable headers via `button[data-wts-sort]`.
- **Carousel** (`<wts-carousel>`): scroll-snap viewport, native touch swipe,
  prev/next buttons, dots, keyboard arrows, `wts-slide-change`.
- **Chart** (`.wts-chart`): inline SVG utilities with bar grow and line draw
  animations, reduced-motion aware.

## Localization: pt-BR and en-US

Locale is resolved from the component's `locale` attribute first, then
`<html lang>`, then `navigator.language`, falling back to `pt-BR`.

```html
<html lang="pt-BR">
<wts-otp length="6" name="code"></wts-otp>
<wts-calendar value="2026-12-24"></wts-calendar>
```

```js
import { setWtsLocale } from 'wts-ui/i18n';

setWtsLocale('en-US'); // sets <html lang="en-US"> and refreshes components
```

Every visible/ARIA default has both locales in `src/i18n.js`:

| Component | pt-BR | en-US |
|---|---|---|
| Toast close | Fechar | Dismiss |
| Sidebar | Menu / Fechar | Menu / Close |
| FAB | Ações | Actions |
| Carousel | Carrossel / Anterior / Próximo | Carousel / Previous / Next |
| Command palette | Paleta de comandos / Buscar comandos… / Nenhum comando encontrado | Command palette / Search commands… / No commands found |
| OTP | Código de verificação / dígito X de Y | Verification code / digit X of Y |
| Dropzone | Arraste arquivos… / Ou solte… / Selecionar arquivos | Drag files here… / Or drop files… / Choose files |
| Calendar | Calendário / Mês anterior / Próximo mês / Limpar data / Dia com registro | Calendar / Previous month / Next month / Clear data / Day with entries |
| Lightbox | Visualizar imagem / Fechar imagem | Image preview / Close image |
| Sortable | Reordenar | Reorder |
| Autocomplete | Buscar / Nenhuma sugestão / Sugestões de … | Search / No suggestions / Suggestions for … |

String overrides are still available through component attributes
(`label`, `placeholder`, `empty-label`, `prev-label`, etc.). Product content is
yours; the playground translates its own copy through `playground.js`.

## Playground

The desktop playground now has a fixed grouped side navigation rail (with
scrollspy highlighting and anchors to every component card), and the component
cards keep their section anchors below the sticky topbar. Open `/playground/`
after `node scripts/serve.mjs`. GitHub's file viewer does
not render `playground/index.html` live (it shows the source, and
`raw.githubusercontent.com` serves HTML as `text/plain`), so open it locally
with the server or `file://` after the build, or use the published **GitHub
Pages** copy at <https://wthiagos.github.io/wts-ui/playground/> (free for
public repositories). `.github/workflows/pages.yml` builds the bundles, stages
the playground plus the CSS/fonts it needs, and deploys to Pages on every push
to `main`. It includes:

- PT / EN switch in the header (saved in `localStorage` when available).
- Glass topbar, concave-notch dock with dot above the active icon, sidebar,
  radial FAB fan with open-state color/shadow, color/disabled refs, tooltips
  in four directions with flip/clamp.
- Buttons with click ripple, pill/rounded/sharp/soft/outline/large shapes,
  busy spinner, disabled toggle, badge buttons, percentage ring button.
- Floating-label inputs (CSS-only animation), placeholder/password/email/
  readonly/disabled/invalid states, animated checkboxes/radios and switches.
- 6-slide carousel, autocomplete + strict combobox toggle, toast 3D stack
  (hover/focus to expand), native dialog with open and close animations,
  lightbox preview, stat card/ledger samples, command palette.
- OTP, animated number stats, Temporal calendar with month/year jump, dropzone,
  sortable list with FLIP motion, sortable table, animated chart, page/card
  transitions.
- Extras: progress bar/dots, breadcrumbs, pill + underline tabs, custom
  `<wts-select>`, range slider, color picker, quantity selector, weather card,
  glass cards, code block with copy, skeleton lazy loading, infinite scroll,
  geometric ribbon/buttons/input and article card + prose.
- New components: containers/grid/panels, input group + form adornments,
  accordion + `<wts-collapse>`, avatars, chips, button group, popover,
  scrollspy, fixed collapsible side nav, list and octagonal pie chart; custom
  `<wts-color-picker>`, `<wts-date-picker>` (clear/reset) and `<wts-hour-picker>`;
  calendar month/year picker dialogs (4×3 months; lazy 12-year batches) with a
  clearable/reset option.
- Topbar switcher for **Dracula / dark / light / Ubuntu dark** themes (plus
  `?theme=light`), persisted locally; the swatches sit on a transparent group
  with no pill background.
- **Geometric mode is the default**; the topbar **Geométrico** switch is on by
  default and turning it off sets `data-wts-shape="rounded"` on `<html>` to
  restore circles/pills (`?shape=rounded` also works; `?shape=geometric` forces
  default). A persistent `.wts-switch-geo` demo remains in Toggles.
- Sidebar demo includes **Esquerda / Direita** buttons to switch the drawer
  side live; the existing topbar menu button opens it from whichever side is
  selected.
- Mobile layout tuned for narrow phones (around 360–430px wide, safe-area
  insets, compact topbar without clipping) and current Firefox/Chromium.
- `?lang=en-US` (or the PT/EN switch) previews English; `?lang=pt-BR` returns
  to Portuguese.

The page includes a `Content-Security-Policy` meta tag with `style-src 'self'`
and `script-src 'self'`; the same policy is sent by `scripts/serve.mjs`.

## Converting the React library ideas to vanilla

These are **original vanilla implementations**, not copies of upstream source,
so no upstream scripts, installers or telemetry are included.

| Upstream | Vanilla in wts-ui | Notes |
|---|---|---|
| Sonner | `toast()` | stack, types, dismiss; no React |
| cmdk | `<wts-command-palette>` | grouped search + combobox/listbox keyboard nav |
| input-otp | `<wts-otp>` | paste, auto-advance, form value |
| number-flow | `<wts-number-flow>` | rAF counter + `Intl.NumberFormat`; no inline styles |
| embla-carousel | `<wts-carousel>` | scroll-snap, touch, dots, keyboard |
| dnd-kit | `<wts-sortable>` | simple pointer/touch list reorder + keyboard, not a full 2D DnD engine |
| react-day-picker | `<wts-calendar>` | month grid, min/max, pt-BR/en-US; no popover layer yet |
| react-dropzone | `<wts-dropzone>` | no upload; emits files |
| TanStack Table | `.wts-table` + `enhanceTable()` | lightweight sortable header helper, not a full headless table engine |
| Floating UI | `.wts-tip` | CSS-only simple tooltip; no collision-aware positioning yet |
| mapcn | — | Not included: requires MapLibre/Tailwind/shadcn and default CARTO network tiles; revisit as a separate self-hosted-map component if needed |

All upstream projects are MIT-licensed (except no code is copied). Their names
are credited for inspiration only.

## Project integration notes

### gym-obsidian
- Sync to `public/vendor/wts-ui/`; link CSS in `public/index.html`; add static
  files to `STATIC` in `src/app.js` and `SHELL` in `public/sw.js`.
- Tokens can override existing variables (`--bg: var(--wts-bg)`, etc.) or be
  adapted in `public/styles.css`.
- Keep `setWtsLocale(locale)` aligned with the app's PT/EN toggle and i18n
  tuples.
- No inline styles are required, so the existing CSP and `test/ui.test.js`
  rules stay valid.

### news-briefs
- The Miniflux theme is injected as Custom CSS / Custom JS; sync or concatenate
  `src/tokens.css` + `src/components.css` + `src/motion.css` and needed JS modules
  into the theme sources during deploy, mapping `--nb-*` tokens to `--wts-*`.
- Preserve its CSP-safe DOM rendering and mobile navigation when adopting the
  glass topbar or dock.

## Layout

```text
src/
  tokens.css themes.css base.css components.css motion.css wts-ui.css
  theme.js i18n.js register.js index.js
  fonts/ (FiraCode-latin*.woff2 + OFL.txt)
  components/
    toast.js dialog.js sidebar.js fab.js command-palette.js autocomplete.js
    select.js otp-input.js number-flow.js carousel.js sortable.js
    calendar.js dropzone.js table.js chart.js dock.js ripple.js
    tooltip.js tabs.js quantity.js infinite-scroll.js copy.js
    accordion.js collapse.js sidenav.js popover.js scrollspy.js pie-chart.js
    color-picker.js picker.js
playground/
  index.html playground.css playground.js
  standalone.js (generated by build; classic bundle for file://)
scripts/
  serve.mjs sync.mjs build.mjs
test/
  utils.test.js i18n.test.js static.test.js
```

`src/components/` also contains `dock.js` (notch positioning) and `ripple.js`
(button drop effect). `dist/wts-ui.min.css` and `dist/wts-ui.min.js` are
generated by `node scripts/build.mjs` and gitignored.

## Scope and roadmap

- The repository is MIT licensed (`LICENSE`). The npm package stays
  `"private": true` so it is not published to npm accidentally. Fira Code is
  redistributed under SIL OFL 1.1 (`src/fonts/OFL.txt`); upstream MIT/Apache/
  CC-BY inspiration notices are in `src/fonts/`/README credits.
- Next integration step: apply tokens + shell components to `gym-obsidian` and
  the `news-briefs` theme, then add components only where both projects need
  them.
- Possible later additions: self-hosted MapLibre map, popover-positioned
  tooltip/calendar, richer table state, and an optional CSS concat script for
  single-request production delivery.
