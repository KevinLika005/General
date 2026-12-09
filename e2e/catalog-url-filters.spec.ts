import {
  currentParams,
  expect,
  productCards,
  readResultCount,
  resultLabel,
  test,
} from './fixtures';

// Regression suite for the catalog URL <-> filter sync. Before the fix, two effects raced on
// load: deep-link params were either stripped from the URL or ignored by the results.

test.describe('catalog deep links', () => {
  let total = 0;

  test.beforeEach(async ({ page }) => {
    await page.goto('/equipment');
    total = await readResultCount(page);
    expect(total).toBeGreaterThan(1);
  });

  const deepLinks = [
    { name: 'condition', query: 'condition=used' },
    { name: 'availability', query: 'availability=available' },
    { name: 'category', query: 'category=heavy-equipment' },
    { name: 'brand', query: 'brand=Caterpillar' },
    { name: 'search', query: 'q=excavator' },
    { name: 'combined', query: 'condition=used&sort=price-asc' },
  ];

  for (const { name, query } of deepLinks) {
    test(`${name} param survives load and filters results`, async ({ page }) => {
      await page.goto(`/equipment?${query}`);
      const filtered = await readResultCount(page);

      expect(filtered).toBeGreaterThan(0);
      if (!query.startsWith('sort')) expect(filtered).toBeLessThanOrEqual(total);
      await expect(productCards(page)).toHaveCount(filtered);

      // Give any late effect a chance to rewrite the URL, then check it still says the same thing.
      await page.waitForTimeout(300);
      const expected = new URLSearchParams(query);
      for (const [key, value] of expected) {
        expect(currentParams(page).get(key), `URL param ${key}`).toBe(value);
      }
      await expect(resultLabel(page)).toHaveText(new RegExp(`^${filtered} `));
    });
  }

  test('brand filter shows only that brand', async ({ page }) => {
    await page.goto('/equipment?brand=Caterpillar');
    const cards = productCards(page);
    await expect(cards.first()).toBeVisible();
    for (const card of await cards.all()) {
      await expect(card).toContainText('Caterpillar');
    }
  });

  test('condition filter narrows results below the full catalog', async ({ page }) => {
    await page.goto('/equipment?condition=used');
    expect(await readResultCount(page)).toBeLessThan(total);
    await expect(page.getByRole('button', { name: 'Used', exact: true })).toBeVisible();
  });

  test('invalid params are dropped instead of breaking the page', async ({ page }) => {
    await page.goto('/equipment?condition=broken&sort=nope&yearMin=abc');
    await expect(resultLabel(page)).toHaveText(new RegExp(`^${total} `));
    await expect.poll(() => currentParams(page).toString()).toBe('');
  });

  test('unrelated params such as utm tags are kept', async ({ page }) => {
    await page.goto('/equipment?utm_source=newsletter&condition=used');
    await expect(page.getByRole('button', { name: 'Used', exact: true })).toBeVisible();
    await page.waitForTimeout(300);
    expect(currentParams(page).get('utm_source')).toBe('newsletter');
    expect(currentParams(page).get('condition')).toBe('used');
  });
});

test.describe('catalog filter UI writes to the URL', () => {
  test('removing a filter chip clears it from the URL and the results', async ({ page }) => {
    await page.goto('/equipment');
    const total = await readResultCount(page);

    await page.goto('/equipment?condition=used');
    const chip = page.getByRole('button', { name: 'Used', exact: true });
    await expect(chip).toBeVisible();
    await chip.click();

    await expect(resultLabel(page)).toHaveText(new RegExp(`^${total} `));
    await expect.poll(() => currentParams(page).has('condition')).toBe(false);
  });

  test('clear all also clears a brand that came from the URL', async ({ page }) => {
    await page.goto('/equipment');
    const total = await readResultCount(page);

    await page.goto('/equipment?brand=Caterpillar&condition=used');
    // The sidebar has its own "Clear all"; use the one beside the active filter chips.
    await page.getByRole('main').getByRole('button', { name: 'Clear all' }).last().click();

    await expect(resultLabel(page)).toHaveText(new RegExp(`^${total} `));
    await expect.poll(() => currentParams(page).toString()).toBe('');
  });

  test('typing in catalog search updates q', async ({ page }) => {
    await page.goto('/equipment');
    const search = page.getByRole('main').getByRole('searchbox').or(page.getByRole('main').getByRole('textbox')).first();
    await search.fill('excavator');
    await expect.poll(() => currentParams(page).get('q')).toBe('excavator');
    await expect(productCards(page).first()).toBeVisible();
  });

  test('switching to list view is kept in the URL and after reload', async ({ page }) => {
    await page.goto('/equipment');
    await page.getByRole('button', { name: 'List view' }).click();
    await expect.poll(() => currentParams(page).get('view')).toBe('list');
    await page.reload();
    await expect.poll(() => currentParams(page).get('view')).toBe('list');
  });
});

test.describe('navigation between filtered URLs', () => {
  test('back and forward restore the matching filters', async ({ page }) => {
    await page.goto('/equipment');
    const total = await readResultCount(page);

    await page.goto('/equipment?condition=used');
    const used = await readResultCount(page);
    expect(used).toBeLessThan(total);

    await page.goBack();
    await expect(resultLabel(page)).toHaveText(new RegExp(`^${total} `));
    await page.goForward();
    await expect(resultLabel(page)).toHaveText(new RegExp(`^${used} `));
    expect(currentParams(page).get('condition')).toBe('used');
  });

  test('client-side link to a filtered catalog applies it while on the catalog', async ({ page }) => {
    await page.goto('/equipment');
    const total = await readResultCount(page);

    // Same route, new query: the page stays mounted, so the URL must drive the state.
    await page.evaluate(() => {
      window.history.pushState({}, '', '/equipment?condition=used');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await expect.poll(async () => readResultCount(page)).toBeLessThan(total);
    expect(currentParams(page).get('condition')).toBe('used');
  });
});

test.describe('category pages', () => {
  test('subcategory param survives load', async ({ page }) => {
    await page.goto('/equipment/heavy-equipment');
    const all = await readResultCount(page);

    await page.goto('/equipment/heavy-equipment?subcategory=excavation');
    const sub = await readResultCount(page);
    expect(sub).toBeGreaterThan(0);
    expect(sub).toBeLessThanOrEqual(all);
    await page.waitForTimeout(300);
    expect(currentParams(page).get('subcategory')).toBe('excavation');
  });

  test('moving to another category shows that category, not an empty list', async ({ page }) => {
    await page.goto('/equipment/heavy-equipment');
    await expect(productCards(page).first()).toBeVisible();

    await page.evaluate(() => {
      window.history.pushState({}, '', '/equipment/tools-workshop');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/heavy/i);
    await expect(productCards(page).first()).toBeVisible();
    expect(await readResultCount(page)).toBeGreaterThan(0);
  });
});
