import { expect, productCards, readResultCount, test } from './fixtures';

// Runs only in the mobile-chromium project (see playwright.config.ts).

test('mobile menu opens and navigates to the catalog', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open mobile navigation' }).click();
  const menu = page.locator('#mobile-navigation');
  await expect(menu).toBeVisible();
  await menu.getByRole('link', { name: /equipment|catalog/i }).first().click();
  await expect(page).toHaveURL(/\/equipment/);
  await expect(productCards(page).first()).toBeVisible();
});

test('mobile deep link keeps its filter', async ({ page }) => {
  await page.goto('/equipment');
  const total = await readResultCount(page);
  await page.goto('/equipment?condition=used');
  expect(await readResultCount(page)).toBeLessThan(total);
  await page.waitForTimeout(300);
  expect(new URL(page.url()).searchParams.get('condition')).toBe('used');
});
