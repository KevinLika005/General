# General

## Tests

- `npm test`: unit tests (Vitest).
- `npm run test:e2e`: end-to-end tests (Playwright) against the Vite dev server, which the runner starts itself. First run on a machine: `npx playwright install chromium`.
  - Specs live in `e2e/`. Forms post to a fake endpoint the tests intercept, so no mail is sent.
  - `E2E_BASE_URL=http://127.0.0.1:4173 npm run test:e2e` runs against a server you started yourself, e.g. `npm run build:local && npx vite preview`. The form specs need a dev server (or a build with `VITE_MAIL_ENDPOINT=/__e2e__/mail`).
