# Everyday Hub

> **Smart tools for everyday decisions.**

Everyday Hub is a modern, responsive, completely static web app that hosts small, private tools for everyday decisions. Everything runs in the browser – no backend, no database, no paid APIs, nothing you type leaves your device.

| Tool | Category | Status |
|---|---|---|
| BMI Calculator | Health & Wellness | ✅ Available |
| Loan Calculator | Money & Finance | 🕒 Coming Soon |
| Card Dealer Game | Games & Fun | 🕒 Coming Soon |

## Features

- **Configuration-driven home page** – categories and cards are generated from a central feature registry (status, order, visibility, route, icon).
- **BMI Calculator** – weight in kg or lb × height in cm or feet + inches (separate ft and in boxes), automatic unit conversion, example values and help text that follow the chosen unit, validation (empty, zero, negative, non-numeric, unrealistic), WHO adult classification (pluggable standards), animated semicircular gauge, healthy range, formula explanation, tooltips, read-only reference table (170 cm, kg/in by default; kg/in, lb/in, kg/cm, lb/cm) and a medical disclaimer.
- **Coming Soon tools** are visible but not navigable and show informative hover/focus content.
- **Accessible & responsive** – semantic HTML, labelled controls, `aria-live` results, skip link, focus management, keyboard-reachable tooltips, `prefers-reduced-motion` support.
- **Global-ready** – no country assumptions, international units, decimal-comma input, locale-aware number formatting and an i18n message layer ready for more languages.

## Technology stack

HTML5 · CSS3 · JavaScript (ES2022 modules) · Bootstrap 5 · Vite · Vitest (+ jsdom) · GitHub Actions · GitHub Pages. No runtime framework.

## Getting started

Requires **Node.js 20+**.

```bash
npm install        # install dependencies
npm run dev        # dev server with hot reload (http://localhost:5173)
npm test           # run the Vitest suite once
npm run test:watch # tests in watch mode
npm run build      # production build into dist/
npm run preview    # serve dist/ locally (http://localhost:4173)
```

## Project structure

```
index.html                  Vite entry
vite.config.js              base path + Vitest config
src/
  main.js                   bootstraps i18n, registry and the app shell
  core/                     framework-free application core (never tool-specific)
    registry.js             createRegistry(): categories, tools, status, routes, order, visibility
    router.js               hash router resolved against the registry
    app.js                  shell: header/footer, route → page, lazy feature mounting
    i18n.js                 t(), registerMessages(), formatNumber()
  registry/                 ★ the ONLY place tools are registered
    categories.js           category definitions
    tools.js                list of tool manifests
    index.js                builds the app registry
  pages/                    home, not-found, coming-soon, tool-page shell
  shared/                   reusable components (header, footer, tool card, tooltips), icons, theme CSS
  locales/en.js             core messages
  features/
    bmi-calculator/         independent module: manifest, UI, logic, locale, CSS
    loan-calculator/        manifest only (Coming Soon)
    card-dealer/            manifest only (Coming Soon)
tests/                      Vitest suites
.github/workflows/          deploy.yml (Pages) and ci.yml (PRs / branches)
```

## Architecture

1. **Registry** (`src/core/registry.js`) is pure and validated (duplicate ids/routes, unknown categories, available tools without `load()` all throw at startup). It exposes `getCatalog()`, `getTools()`, `getNavigableTools()`, `getToolByRoute()` and more.
2. **Manifests** – each tool owns a `manifest.js` (metadata + lazy `load: () => import('./index.js')`). Registration is one import and one array entry in `src/registry/tools.js`.
3. **Feature contract** – a feature module exports `mount(container, ctx)` and returns a cleanup function. The shell lazy-loads it, so each tool is its own bundle chunk.
4. **Routing** – hash routes (`#/bmi-calculator`) so deep links and refreshes work on GitHub Pages without server rewrites. Routes come from the registry; Coming Soon routes show an info page; unknown routes show Not Found.
5. **i18n** – namespaced messages; features register their own strings next to their code (`bmi.*`). Missing keys fall back to English, then to the key itself.

### Key technical decisions

| Decision | Reason |
|---|---|
| Hash routing | GitHub Pages cannot rewrite SPA URLs; avoids 404 on refresh. |
| `base` from `BASE_PATH` env (default `./`) | Correct asset paths on `https://user.github.io/<repo>/` and anywhere else. |
| Manifests with lazy `load()` | Home page never downloads tool code; tools stay independent. |
| Classify on the **unrounded** BMI | Display rounding (2 dp) must never change a category (e.g. 24.996 shows 25.00 but is Normal). |
| Half-open intervals `[min, max)` | Exact boundaries 18.5 / 25 / 30 belong to the higher category, matching WHO definitions. |
| Standards are validated data | Contiguity, open ends and a healthy category are enforced; thresholds of different standards are never mixed. |
| Inputs are `type="text" inputmode="decimal"` | Lets us validate and explain non-numeric input (type=number silently blanks it) and accept `70,5`. |
| Plausibility limits in base units | 2–650 kg and 50–275 cm, applied after unit conversion. |
| Inline SVG icons, no CDN | Fully offline-capable, no third-party requests. |

## BMI Calculator notes

- BMI = weight (kg) ÷ height (m)², rounded to two decimals.
- WHO adult classification: `< 18.5` Underweight · `18.5–24.9` Normal Weight · `25–29.9` Overweight · `≥ 30` Obesity.
- Add a regional standard by calling `registerStandard({...})` (see `src/features/bmi-calculator/standards.js` and CLAUDE.md). A standard picker appears automatically once more than one is registered.
- BMI is a screening tool, not a diagnosis.

## Adding a new tool (or category)

1. **Create the module** `src/features/<tool-id>/` with:
   - `index.js` exporting `mount(container, ctx)` that returns an optional cleanup function.
   - `manifest.js` default-exporting `{ id, categoryId, name, description, icon, status, route, order, load: () => import('./index.js') }` (and registering its messages with `registerMessages`).
2. **Register it** – import the manifest in `src/registry/tools.js` and add it to the `tools` array.
3. **New category?** Add one object to `src/registry/categories.js` (and its text to `src/locales/en.js`).
4. Add tests in `tests/`.

That's it – the home page, navigation, router and Coming Soon handling update automatically. To launch a Coming Soon tool, add its module, set `status: STATUS.AVAILABLE` and add `load`. To hide something, set `visible: false`.

## Testing

`npm test` runs 147 tests covering: BMI accuracy, all four unit combinations, conversions, classification boundaries (18.5 / 25 / 30), invalid input and edge cases, additional standards, the reference table, gauge geometry, the registry (ordering, visibility, validation, scalability), routing, navigation and availability, home-page generation, i18n and the BMI UI behaviour.

## Deployment (GitHub Pages)

1. Create a GitHub repository and push this project to the `main` branch:
   ```bash
   git remote add origin https://github.com/<user>/<repo>.git
   git add -A && git commit -m "Initial commit" && git push -u origin main
   ```
2. In the repository go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`: install → test → build (with `BASE_PATH=/<repo>/`) → deploy. The site appears at `https://<user>.github.io/<repo>/`.
4. Pull requests and other branches run `ci.yml` (tests + build only).

Using a user/organisation site (`<user>.github.io`) or a custom domain? Set `BASE_PATH: /` in the workflow's build step.

Verify a Pages-style build locally:

```bash
BASE_PATH=/<repo>/ npm run build && npm run preview
```

## Disclaimer

BMI is a screening tool, not a diagnosis. Always consult a qualified healthcare professional for health decisions.
