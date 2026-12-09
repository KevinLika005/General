import { expect, INQUIRY_KEY, mockMailEndpoint, productCards, readResultCount, test } from './fixtures';
import type { Page } from '@playwright/test';

async function openFirstProduct(page: Page) {
  await page.goto('/equipment?availability=available');
  const firstCard = productCards(page).first();
  const title = (await firstCard.getByRole('heading').textContent())?.trim() ?? '';
  await firstCard.getByRole('heading').getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  return title;
}

async function addProductToInquiryList(page: Page) {
  const title = await openFirstProduct(page);
  const addButton = page.getByRole('main').getByRole('button', { name: /^Add to Inquiry/ }).first();
  await addButton.click();
  await expect(page.getByRole('main').getByRole('button', { pressed: true }).first()).toBeVisible();
  return title;
}

async function fillQuoteForm(page: Page) {
  const form = page.locator('form').filter({ has: page.locator('[name="products_json"]') });
  await form.locator('[name="fullName"]').fill('E2E Tester');
  await form.locator('[name="companyName"]').fill('E2E Company');
  await form.locator('[name="email"]').fill('e2e@example.com');
  await form.locator('[name="phone"]').fill('+355 69 000 0000');
  await form.locator('[name="location"]').fill('Tirana');
  for (const name of ['inquiryType', 'contactMethod', 'timeline']) {
    await form.locator(`select[name="${name}"]`).selectOption({ index: 1 });
  }
  const message = form.locator('[name="message"]');
  if (await message.count()) await message.fill('Automated end-to-end test request.');
  await form.locator('[name="consent"]').check();
  return form;
}

test.describe('core pages', () => {
  const pages = ['/', '/equipment', '/equipment/heavy-equipment', '/deals', '/brands', '/inquiry-list', '/request-quote', '/contact', '/faq', '/about'];

  for (const path of pages) {
    test(`${path} renders without console errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.getByRole('contentinfo')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('unknown route shows the not-found page', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('That catalog page does not exist');
  });

  test('unknown category shows the not-found page', async ({ page }) => {
    await page.goto('/equipment/not-a-category');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('That catalog page does not exist');
  });
});

test.describe('browsing', () => {
  test('home page leads into the catalog', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('main').getByRole('link', { name: /equipment|catalog/i }).first().click();
    await expect(page).toHaveURL(/\/equipment/);
    expect(await readResultCount(page)).toBeGreaterThan(0);
  });

  test('product card opens the product detail page', async ({ page }) => {
    await openFirstProduct(page);
    await expect(page).toHaveURL(/\/equipment\/[^/]+\/[^/]+$/);
  });

  test('site search finds products', async ({ page }) => {
    await page.goto('/search?q=excavator');
    await expect(page.getByRole('main').getByRole('link', { name: /excavator/i }).first()).toBeVisible();
  });
});

test.describe('inquiry list and quote request', () => {
  test('added product appears in the inquiry list and survives a reload', async ({ page }) => {
    const title = await addProductToInquiryList(page);

    await page.goto('/inquiry-list');
    await expect(page.getByRole('main').getByText(title).first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole('main').getByText(title).first()).toBeVisible();

    const stored = await page.evaluate((key) => localStorage.getItem(key), INQUIRY_KEY);
    expect(JSON.parse(stored ?? '[]')).toHaveLength(1);
  });

  test('removing the product empties the inquiry list', async ({ page }) => {
    const title = await addProductToInquiryList(page);
    await page.goto('/inquiry-list');
    await page.getByRole('button', { name: `Remove ${title}` }).click();
    await expect(page.getByRole('heading', { name: 'Your Inquiry List is empty' })).toBeVisible();
  });

  test('quote request sends the selected product and clears the list on success', async ({ page }) => {
    const requests = await mockMailEndpoint(page, {
      body: { ok: true, code: 'MAIL_SENT', message: 'sent', requestId: 'e2e-1' },
    });
    const title = await addProductToInquiryList(page);

    await page.goto('/request-quote');
    await expect(page.getByRole('main').getByText(title).first()).toBeVisible();
    const form = await fillQuoteForm(page);
    await form.getByRole('button', { name: 'Submit Request' }).click();

    await expect(page.getByText('Your request was sent successfully.')).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain('request_quote');
    expect(requests[0]).toContain('E2E Company');
    await expect
      .poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]').length, INQUIRY_KEY))
      .toBe(0);
  });

  test('a failed send keeps the form and the inquiry list', async ({ page }) => {
    await mockMailEndpoint(page, {
      status: 500,
      body: { ok: false, code: 'MAIL_FAILED', message: 'smtp down', fields: [] },
    });
    const title = await addProductToInquiryList(page);

    await page.goto('/request-quote');
    const form = await fillQuoteForm(page);
    await form.getByRole('button', { name: 'Submit Request' }).click();

    await expect(page.getByText('Your request was sent successfully.')).toHaveCount(0);
    await expect(page.getByRole('alert').first()).toBeVisible();
    await expect(form.locator('[name="companyName"]')).toHaveValue('E2E Company');
    await expect(page.getByRole('main').getByText(title).first()).toBeVisible();
  });
});

test.describe('language', () => {
  test.use({ language: 'sq' });

  test('defaults to Albanian and switches to English', async ({ page }) => {
    await page.goto('/equipment');
    await expect(page.locator('html')).toHaveAttribute('lang', 'sq');
    await expect(page.getByText(/^\d+ rezultate$/).first()).toBeVisible();

    await page.getByRole('button', { name: /language|gjuh/i }).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText(/^\d+ results$/).first()).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
