import { test as base, expect, type Page } from '@playwright/test';

export const MAIL_ENDPOINT = '**/__e2e__/mail';

/** Storage keys from src/i18n/config.ts and src/context/InquiryContext.tsx. */
const LANGUAGE_KEY = 'general-trading-language';
export const INQUIRY_KEY = 'general-trading-inquiry-list';

/**
 * Every test starts in English with an empty inquiry list. English keeps selectors readable;
 * the Albanian default is covered by the language test.
 */
export const test = base.extend<{ language: 'en' | 'sq' }>({
  language: ['en', { option: true }],
  page: async ({ page, language }, use) => {
    await page.addInitScript(
      ({ key, value }) => {
        if (!sessionStorage.getItem('__e2e_seeded')) {
          localStorage.clear();
          localStorage.setItem(key, value);
          sessionStorage.setItem('__e2e_seeded', '1');
        }
      },
      { key: LANGUAGE_KEY, value: language },
    );
    await use(page);
  },
});

export { expect };

/**
 * The count label above catalog results: "N results" on the catalog and deals pages,
 * "N products in view" on category pages. The copy has no singular form.
 */
export function resultLabel(page: Page) {
  return page.getByText(/^\d+ (results|products in view)$/).first();
}

export async function readResultCount(page: Page) {
  await expect(resultLabel(page)).toBeVisible();
  return Number((await resultLabel(page).textContent())?.match(/\d+/)?.[0]);
}

/** Product cards in the catalog results grid/list. */
export function productCards(page: Page) {
  return page.locator('main article');
}

/** Query string of the current URL, as URLSearchParams. */
export function currentParams(page: Page) {
  return new URL(page.url()).searchParams;
}

export async function mockMailEndpoint(
  page: Page,
  response: { status?: number; body: Record<string, unknown> },
) {
  const requests: string[] = [];
  await page.route(MAIL_ENDPOINT, async (route) => {
    requests.push(route.request().postData() ?? '');
    await route.fulfill({
      status: response.status ?? 200,
      contentType: 'application/json',
      body: JSON.stringify(response.body),
    });
  });
  return requests;
}
