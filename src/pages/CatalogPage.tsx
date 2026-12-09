import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { CatalogResults } from '../components/common/CatalogResults';
import { SearchBar } from '../components/common/SearchBar';
import { getCategories, getProducts } from '../data/catalog';
import { useCatalogFilters } from '../hooks/useCatalogFilters';
import { useCatalogUrlSync } from '../hooks/useCatalogUrlSync';
import { parseCatalogSearchParams } from '../utils/catalogUrl';
import { routes } from '../utils/routes';

export function CatalogPage() {
  const { t } = useTranslation();
  const categories = getCategories();
  const products = getProducts();
  const [searchParams] = useSearchParams();
  const catalog = useCatalogFilters(products, {
    initialFilters: parseCatalogSearchParams(searchParams),
  });
  const { clearAllFilters, filteredProducts, filters, setFilters } = catalog;
  useCatalogUrlSync(filters, setFilters);

  return (
    <>
      <section className="wide-shell pb-4 pt-5">
        <Breadcrumbs items={[{ label: t('common.labels.home'), to: routes.home }, { label: t('common.labels.equipment') }]} />
        <div className="mt-3 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <h1 className="text-[clamp(1.875rem,1.4rem+1.3vw,2.75rem)]">{t('pages.catalog.heading')}</h1>
          <div className="w-full xl:max-w-md">
            <SearchBar
              buttonLabel={t('common.actions.searchCatalog')}
              compact
              onChange={(value) => setFilters((current) => ({ ...current, search: value }))}
              onSubmit={() => undefined}
              placeholder={t('pages.catalog.searchPlaceholder')}
              value={filters.search}
            />
          </div>
        </div>
        <nav aria-label={t('common.labels.productGroups')} className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {categories.map((category) => (
            <Link className="chip whitespace-nowrap" key={category.slug} to={routes.category(category.slug)}>
              {category.title}
            </Link>
          ))}
        </nav>
      </section>

      <section className="wide-shell pb-20">
        <CatalogResults
          catalog={catalog}
          clearLabel={t('common.actions.clearAll')}
          emptyState={
            <EmptyState
              actionLabel={t('common.actions.clearFilters')}
              description={t('pages.catalog.noResults.description')}
              onAction={clearAllFilters}
              secondaryActionLabel={t('common.actions.browseEquipment')}
              secondaryActionTo={routes.equipment}
              title={t('pages.catalog.noResults.title')}
            />
          }
          mobileFiltersLabel={t('pages.catalog.mobileFiltersLabel')}
          resultLabel={t('common.status.results', { count: filteredProducts.length })}
        />
      </section>
    </>
  );
}
