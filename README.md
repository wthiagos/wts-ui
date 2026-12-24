# wts-ui

Personal, zero-dependency vanilla UI kit and design tokens shared across my
local-first projects (starting with [gym-obsidian](../gym-obsidian) and the
[news-briefs](../news-briefs) Miniflux theme).

- **No runtime dependencies**, no framework, no build step.
- **Plain ES modules + external CSS**, with light DOM custom elements (`<wts-*>`).
- **Dracula tokens first**, easy to theme through `--wts-*` custom properties.
- **pt-BR + en-US** built in for every component label and ARIA string.
- **CSP-friendly**: no inline styles or inline event handlers, so it works with
  `style-src 'self'` / `script-src 'self'`.
- **Playground** in [`playground/`](./playground/index.html) showing every
  component with a PT / EN switch.

## Quick start

```sh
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

Produces two single-line files in `dist/` with no dependencies:

- `dist/wts-ui.min.css` — all four stylesheets concatenated and minified.
- `dist/wts-ui.min.js` — all modules bundled into one self-contained ES module
  (registers every custom element and exports the public helpers).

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

### Tests

```sh
node --test
```

Tests use Node built-ins only (`node:test`, `node:assert/strict`), check pure
utilities, locale strings, static CSP rules, CSS balance, package exports, and
the sync and build scripts (including importing the minified bundle).

### Sync into a raw static project

For projects that cannot or should not install npm packages (for example
`gym-obsidian`, which keeps zero runtime dependencies):

```sh
node scripts/sync.mjs ../gym-obsidian/public/vendor/wts-ui
```

The target receives the readable `src` tree plus single-line `wts-ui.min.css`
and `wts-ui.min.js`. Minimal production usage:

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
| `wts-ui/otp` | `<wts-otp>` + `sanitizeOtp()` |
| `wts-ui/number-flow` | `<wts-number-flow>` + `formatNumber()` |
| `wts-ui/carousel` | `<wts-carousel>` |
| `wts-ui/sortable` | `<wts-sortable>` |
| `wts-ui/calendar` | `<wts-calendar>` + date helpers |
| `wts-ui/dropzone` | `<wts-dropzone>` + `formatBytes()` |
| `wts-ui/table` | `enhanceTable()`, `compareCells()` |
| `wts-ui/chart` | `prepareChart()`, `replayChart()` |
| `wts-ui/i18n` | `setWtsLocale()`, `resolveLocale()`, `translate()`, ... |

## Components

### Foundations
- `src/tokens.css`: Dracula palette, spacing (4px rhythm), radii, shadows,
  type scale, motion durations/easings, z-index and safe-area-aware bottom
  offsets.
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
  `.is-active`). `src/components/dock.js` measures the active item and sets
  `--wts-notch-x`; the registered `@property` lets the cutout slide smoothly
  between items. Without JS it stays a clean pill. Use it for 3–5 primary
  destinations. Hovering any dock item wiggles its icon and adds an accent
  drop-shadow.
- **Sidebar** (`<wts-sidebar>`): left/right drawer with backdrop, Esc close,
  focus trap, focus restore and scroll lock — for complex menus.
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
  info/success/danger types, auto-dismiss, a smaller close icon, ARIA live host
  and motion-safe enter/leave animations.
- **Dialog** (`dialog.wts-dialog`): native `<dialog>` with backdrop click close,
  Esc, declarative open/close triggers, and **animated open + close**
  (dialog + backdrop; respects `prefers-reduced-motion`).
- **Command palette** (`<wts-command-palette>`): cmdk-style search with
  grouped results, keyboard navigation, Ctrl/Cmd+K shortcut, accessible
  combobox/listbox attributes.
- **Button, field, select, textarea, checkbox/radio, badge, chip, card,
  empty state** (`.wts-*` classes) with disabled, busy and focus states.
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
  checked/disabled/focus states.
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
  addition to the sibling selectors. The playground demonstrates them all as
  floating-label fields.
- **Styled select** (`<wts-select>`): custom single-select combobox replacing
  native dropdown chrome. Reads `<option>` children or `items`; renders a
  themed trigger, animated glass panel, check mark on selected item, keyboard
  navigation and `change` / `wts-select` events. It is strict by design
  (only list values) while `<wts-autocomplete>` stays free-text by default.
- **Themes** (`src/themes.css`, `src/theme.js`): switch between **Dracula**
  (default), a neutral **dark** theme, a **light/white** theme and **Ubuntu
  dark** via `setWtsTheme('dark' | 'light' | 'ubuntu' | 'dracula')` or
  `data-wts-theme` on `<html>`. Playground has a 4-swatch switcher with
  persistence (and `?theme=light` support).
- **Geometric variants**: chamfered `.wts-btn-geo` buttons, `.wts-geo-field` /
  `.wts-geo-input` polygon inputs, `.wts-geo-chip`, and an arrow-ribbon
  `.wts-geo-ribbon` / `.wts-geo-segment` set for Powerline-like status/progress
  strips.
- **Article component**: `.wts-article` card (media, badges, meta, title,
  excerpt, footer/actions), `.wts-article-compact` row variant,
  `.wts-article-list` stack, plus `.wts-prose` reader typography for article
  bodies (headings, links, quotes, lists, code, hr). Designed for news feeds
  like `news-briefs`.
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
- **Calendar** (`<wts-calendar>`): dependency-free month grid with **month and
  year selects** to jump directly between months/years, prev/next buttons,
  min/max, keyboard-friendly day buttons, locale-aware names,
  `change`/`wts-date-select` and `wts-month-change`.
  Uses the modern **Temporal API** (`Temporal.PlainDate`, `Temporal.Now`)
  instead of `Date`; requires Baseline 2026 browsers / Node 26. Helpers:
  `toIsoDate()`, `parseIsoDate()` (returns `Temporal.PlainDate | null`),
  `buildMonthMatrix(year, month1to12, firstDay)`.
- **Dropzone** (`<wts-dropzone>`): click/drag-drop file picker, file list with
  formatted sizes, `wts-files` event, no upload/network behavior.
- **Sortable list** (`<wts-sortable>`): pointer/touch drag handle plus
  ArrowUp/Down/Home/End keyboard reordering, `wts-reorder` event. Reorders use
  FLIP animations (WAAPI, `wts-sortable-flip`) so siblings glide into place
  during drag and keyboard moves.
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
| Calendar | Calendário / Mês anterior / Próximo mês | Calendar / Previous month / Next month |
| Sortable | Reordenar | Reorder |
| Autocomplete | Buscar / Nenhuma sugestão / Sugestões de … | Search / No suggestions / Suggestions for … |

String overrides are still available through component attributes
(`label`, `placeholder`, `empty-label`, `prev-label`, etc.). Product content is
yours; the playground translates its own copy through `playground.js`.

## Playground

Open `/playground/` after `node scripts/serve.mjs`. It includes:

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
  command palette.
- OTP, animated number stats, Temporal calendar with month/year jump, dropzone,
  sortable list with FLIP motion, sortable table, animated chart, page/card
  transitions.
- Extras: progress bar/dots, breadcrumbs, pill + underline tabs, custom
  `<wts-select>`, range slider, color picker, quantity selector, weather card,
  glass cards, code block with copy, skeleton lazy loading, infinite scroll,
  geometric ribbon/buttons/input and article card + prose.
- Topbar switcher for **Dracula / dark / light / Ubuntu dark** themes (plus
  `?theme=light`), persisted locally.
- Mobile layout tuned for narrow phones (around 390–430px wide, safe-area
  insets) and current Firefox/Chromium.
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
  components/
    toast.js dialog.js sidebar.js fab.js command-palette.js autocomplete.js
    select.js otp-input.js number-flow.js carousel.js sortable.js
    calendar.js dropzone.js table.js chart.js dock.js ripple.js
    tooltip.js tabs.js quantity.js infinite-scroll.js copy.js
playground/
  index.html playground.css playground.js
scripts/
  serve.mjs sync.mjs build.mjs
test/
  utils.test.js i18n.test.js static.test.js
```

`src/components/` also contains `dock.js` (notch positioning) and `ripple.js`
(button drop effect). `dist/wts-ui.min.css` and `dist/wts-ui.min.js` are
generated by `node scripts/build.mjs` and gitignored.

## Scope and roadmap

- Private personal package; add a license before sharing publicly or publishing.
- Next integration step: apply tokens + shell components to `gym-obsidian` and
  the `news-briefs` theme, then add components only where both projects need
  them.
- Possible later additions: self-hosted MapLibre map, popover-positioned
  tooltip/calendar, richer table state, and an optional CSS concat script for
  single-request production delivery.
