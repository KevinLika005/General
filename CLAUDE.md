# General Trading Setup

Project: General Trading — B2B inquiry-commerce catalog.
No checkout, no payments, no live pricing engine.
Stack: Vite 5, React 18, TypeScript, Tailwind 3, React Router 7, i18next.
Repo: ~/Documents/General

## Data rules
- Catalog data lives in `src/data/*.ts`.
- For product/category/brand edits, first read `INVENTORY_GUIDE.md`.
- Do not invent products, brands, contacts, or specs.
- Preserve TypeScript types.
- Keep `sq` and `en` localization complete.
- Do not change unrelated page logic when editing data.

## Safety rules
- Never print or commit secrets.
- Never commit `.env`, `server/mail/config.local.php`, or local credentials.
- Do not add a database/CMS unless explicitly requested.

## Quality rules
Before saying a task is done, run:
- `npm test`
- `npm run test:e2e` (Playwright; first run needs `npx playwright install chromium`)
- `npm run lint`
- `npm run typecheck`
- `npm run audit:i18n`
- `npm run check:images`
- `npm run build:local` (local check; allows a placeholder `VITE_SITE_URL`)

`npm run build` is the production build: it refuses a missing or placeholder `VITE_SITE_URL`. Never deploy a `build:local` output. SEO setup: `docs/seo-plan.md`.

## Known blockers
- `VITE_MAIL_ENDPOINT` + PHP mail pipeline not fully turnkey.
- `src/data/contact.ts` missing real sales contacts.
- Dark/light theme not fully QA'd.
