import type { CatalogSort, ProductAvailability, ProductCondition } from '../data/catalog';
import { createDefaultFilters, type CatalogFilterState } from '../hooks/useCatalogFilters';
import { resolveTaxonomySelection } from './catalog';
import type { PriceBand } from './filters';

/** URL parameter for each filter. Order here is the order params appear in the URL. */
const paramNames = {
  search: 'q',
  brand: 'brand',
  category: 'category',
  subcategory: 'subcategory',
  productType: 'type',
  condition: 'condition',
  availability: 'availability',
  priceBand: 'priceBand',
  yearMin: 'yearMin',
  yearMax: 'yearMax',
  hoursMax: 'hoursMax',
  mileageMax: 'mileageMax',
  location: 'location',
  tag: 'tag',
  sort: 'sort',
  viewMode: 'view',
} as const satisfies Record<keyof CatalogFilterState, string>;

const conditions: readonly ProductCondition[] = ['new', 'used', 'refurbished'];
const availabilities: readonly ProductAvailability[] = ['available', 'incoming', 'reserved', 'sold'];
const priceBands: readonly PriceBand[] = ['under-5000', 'under-25000', 'under-100000', 'price-on-request'];
const sorts: readonly CatalogSort[] = [
  'newest',
  'price-asc',
  'price-desc',
  'year-desc',
  'hours-asc',
  'mileage-asc',
];

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.find((option) => option === value) ?? fallback;
}

function numeric(value: string | null) {
  return value && /^\d+$/.test(value) ? value : '';
}

/**
 * Reads the full filter state from URL params. Missing or invalid params fall back to defaults.
 * On a category page (`fixedCategory`), the category comes from the path, not the query.
 */
export function parseCatalogSearchParams(
  params: URLSearchParams,
  fixedCategory?: string,
): CatalogFilterState {
  const defaults = createDefaultFilters(fixedCategory);
  const taxonomy = resolveTaxonomySelection({
    categorySlug: fixedCategory ?? (params.get(paramNames.category) || undefined),
    subcategorySlug: params.get(paramNames.subcategory) || undefined,
    productTypeSlug: params.get(paramNames.productType) || undefined,
  });

  return {
    search: params.get(paramNames.search) ?? '',
    category: fixedCategory ?? taxonomy.categorySlug ?? 'all',
    subcategory: taxonomy.subcategorySlug ?? 'all',
    productType: taxonomy.productTypeSlug ?? 'all',
    brand: params.get(paramNames.brand) || 'all',
    condition: pick(params.get(paramNames.condition), conditions, defaults.condition),
    availability: pick(params.get(paramNames.availability), availabilities, defaults.availability),
    priceBand: pick(params.get(paramNames.priceBand), priceBands, defaults.priceBand),
    yearMin: numeric(params.get(paramNames.yearMin)),
    yearMax: numeric(params.get(paramNames.yearMax)),
    hoursMax: numeric(params.get(paramNames.hoursMax)),
    mileageMax: numeric(params.get(paramNames.mileageMax)),
    location: params.get(paramNames.location) || 'all',
    tag: params.get(paramNames.tag) || 'all',
    sort: pick(params.get(paramNames.sort), sorts, defaults.sort),
    viewMode: params.get(paramNames.viewMode) === 'list' ? 'list' : 'grid',
  };
}

/**
 * Writes the filter state onto a copy of `base`. Params this module does not own (e.g. utm_*)
 * are kept; default values are left out so a clean catalog has a clean URL.
 */
export function serializeCatalogFilters(
  filters: CatalogFilterState,
  base: URLSearchParams = new URLSearchParams(),
  fixedCategory?: string,
): URLSearchParams {
  const defaults = createDefaultFilters(fixedCategory);
  const next = new URLSearchParams(base);

  (Object.keys(paramNames) as Array<keyof CatalogFilterState>).forEach((key) => {
    next.delete(paramNames[key]);
  });

  (Object.keys(paramNames) as Array<keyof CatalogFilterState>).forEach((key) => {
    if (key === 'category' && fixedCategory) return;
    const value = filters[key];
    if (value && value !== defaults[key]) {
      next.set(paramNames[key], value);
    }
  });

  return next;
}
