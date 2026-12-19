# CLAUDE.md – Everyday Hub

Static, client-side web app ("Smart tools for everyday decisions."). Vite + vanilla ES modules + Bootstrap 5, tested with Vitest, deployed to GitHub Pages. **No backend, database, Python or paid APIs – ever.**

## Commands

```bash
npm run dev | npm test | npm run build | npm run preview
BASE_PATH=/<repo>/ npm run build   # GitHub Pages-style build
```
Node 20+. (If `node` is not on PATH locally, it may live in `~/.local/node/bin`.)

## Architecture

- `src/core/` – framework-free core: `registry.js`, `router.js`, `app.js`, `i18n.js`. **Must never import from or mention a specific tool.**
- `src/registry/` – the only place where tools/categories are registered (`categories.js`, `tools.js`).
- `src/features/<tool-id>/` – one independent module per tool: `manifest.js` (metadata, lazy `load`, registers its i18n messages), `index.js` (exports `mount(container, ctx)` → optional cleanup fn), logic, UI, CSS, `locales/`.
- `src/shared/` – reusable UI (header/footer, tool card, tooltips, icons) and `styles/theme.css` design tokens.
- `src/pages/` – home / messages / tool-page shell, all generated from the registry.
- Routing is **hash-based** (`#/route`) because GitHub Pages cannot rewrite URLs. Do not switch to the History API.
- Vite `base` comes from `BASE_PATH` (default `./`). Never hard-code absolute asset paths in source; put static files in `public/` and reference them from `index.html` only.

## Feature registration rules (adding a tool / category)

1. Create `src/features/<tool-id>/` with `index.js` (`export function mount(container, ctx)`) and `manifest.js`:
   `{ id, categoryId, name, description, icon, status, route, order, visible?, comingSoonMessage?, load: () => import('./index.js') }`.
   `name`/`description` are i18n keys registered in the manifest via `registerMessages('en', {...})`.
2. Import the manifest in `src/registry/tools.js` and append it to `tools`.
3. New category → append to `src/registry/categories.js` (+ strings in `src/locales/en.js`).
4. Add tests. Run `npm test`.

Do **not** edit `home.js`, `app.js`, `router.js`, `registry.js` or other tools' folders to add a tool. If you feel you must, the abstraction is missing something – extend the core generically and add tests.

Status rules: `available` requires `load()` (enforced – startup throws). `coming-soon` tools render as non-navigable cards with tooltip text (`comingSoonMessage`) and a Coming Soon page if their URL is typed. `visible: false` removes a tool/category everywhere. Ordering is `order` ascending, then `id`.

Feature contract: `mount` must render only inside `container`, attach listeners to elements it creates, and return a cleanup function (dispose tooltips, remove global listeners/timers). Call `initTooltips(root)` for tooltips you render after mounting (the shell already runs it once after `mount`).

## Coding conventions

- ES2022 modules, no framework, no globals. Prefer small pure functions; keep DOM code separate from logic (see `calculator.js` vs `ui.js`).
- Escape anything dynamic going into `innerHTML` with `escapeHtml`. Never insert raw user input as HTML.
- All user-visible strings go through `t()` – no hard-coded English in UI code. Use `formatNumber()` for displayed numbers.
- No country-specific wording, currencies, units or assumptions in shared UI. Units are configuration (`units.js`).
- Keep CSS feature-scoped (feature `*.css` imported from its UI) and use the design tokens in `theme.css`.

## BMI module rules

- BMI = kg / m²; round to 2 dp **for display only**; classify on the unrounded value with half-open intervals `[min, max)`.
- Default standard is WHO adult (`<18.5`, `18.5–24.9`, `25–29.9`, `≥30`). Alternative standards are added with `registerStandard()` in their own file (contiguous categories, open-ended ends, exactly one `healthy` category, gauge range enclosing all thresholds). **Never mix thresholds between standards** and never hard-code thresholds outside `standards.js`.
- Validation limits live in `LIMITS` (base units kg/cm). Error codes → messages `bmi.errors.<code>`.
- Reference table: 170 cm illustrative height, default kg + inches, read-only, derived from kg/cm values and converted for display only.
- The medical disclaimer ("screening tool, not a diagnosis") must stay visible on the page.

## UI/UX guidelines

- SaaS look: rounded cards, soft shadows, indigo/cyan accent, generous spacing, consistent type scale from `theme.css`.
- Mobile-first Bootstrap grid; verify at ~390 px, ~768 px and desktop.
- Accessibility: every input has a label; errors use `aria-invalid` + `aria-describedby`; results in an `aria-live` region; visible focus; tooltips reachable by keyboard; colour is never the only signal (labels accompany colours); respect `prefers-reduced-motion`. Contrast ≥ WCAG AA.
- Hover effects are subtle (lift/shadow); Coming Soon cards must never look or behave like links.

## Testing

Vitest + jsdom, files in `tests/*.test.js`, shared setup in `tests/setup.js` (registers core messages). Cover: logic (pure), registry behaviour, routing/navigation/availability, and key UI flows. New tools need at least logic + registration tests. All tests must pass before any change is considered complete.

## Preserving existing functionality

- Don't change a tool's route/id once published (deep links) – add a new tool instead, or keep the old route working.
- Run `npm test` and `npm run build` before finishing; run `BASE_PATH=/x/ npm run build` when touching paths or `vite.config.js`.
- Don't weaken or delete existing tests to make a change pass; update them only when behaviour is intentionally changed.
- Avoid unrelated refactors in modules you are not working on.

## Deployment

`.github/workflows/deploy.yml` (push to `main`) = `npm ci` → `npm test` → `npm run build` with `BASE_PATH=/<repo-name>/` → upload `dist/` → GitHub Pages. Repository Settings → Pages → Source must be "GitHub Actions". `ci.yml` runs tests + build on PRs/branches.
