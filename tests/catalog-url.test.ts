import { describe, expect, it } from 'vitest';
import { createDefaultFilters } from '../src/hooks/useCatalogFilters';
import { parseCatalogSearchParams, serializeCatalogFilters } from '../src/utils/catalogUrl';

describe('catalog URL params', () => {
  it('parses valid params into filter state', () => {
    const filters = parseCatalogSearchParams(
      new URLSearchParams('q=pump&condition=used&availability=available&sort=price-asc&view=list&yearMin=2015'),
    );
    expect(filters).toMatchObject({
      search: 'pump',
      condition: 'used',
      availability: 'available',
      sort: 'price-asc',
      viewMode: 'list',
      yearMin: '2015',
    });
  });

  it('falls back to defaults for invalid values', () => {
    const filters = parseCatalogSearchParams(new URLSearchParams('condition=broken&sort=nope&yearMin=abc'));
    expect(filters).toEqual(createDefaultFilters());
  });

  it('round-trips without adding default values', () => {
    const query = 'q=pump&condition=used&sort=price-asc';
    const serialized = serializeCatalogFilters(parseCatalogSearchParams(new URLSearchParams(query)));
    expect(serialized.toString()).toBe(query);
    expect(serializeCatalogFilters(createDefaultFilters()).toString()).toBe('');
  });

  it('keeps params it does not own', () => {
    const base = new URLSearchParams('utm_source=newsletter&condition=new');
    const next = serializeCatalogFilters({ ...createDefaultFilters(), condition: 'used' }, base);
    expect(next.get('utm_source')).toBe('newsletter');
    expect(next.get('condition')).toBe('used');
  });

  it('takes the category from the path on category pages', () => {
    const filters = parseCatalogSearchParams(new URLSearchParams('category=other&subcategory=excavation'), 'heavy-equipment');
    expect(filters.category).toBe('heavy-equipment');
    expect(filters.subcategory).toBe('excavation');
    const serialized = serializeCatalogFilters(filters, new URLSearchParams(), 'heavy-equipment');
    expect(serialized.has('category')).toBe(false);
    expect(serialized.get('subcategory')).toBe('excavation');
  });
});
