import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { parseCatalogSearchParams, serializeCatalogFilters } from '../utils/catalogUrl';
import type { CatalogFilterState } from './useCatalogFilters';

/**
 * Keeps catalog filters and the URL query in step, in both directions.
 *
 * One ref holds the last location both sides agreed on. A URL change that differs from it came
 * from outside (link, back/forward, header search) and is parsed into state; a state change that
 * differs from it came from the filter UI and is written to the URL. Each side only reacts to its
 * own changes, so the two effects can no longer overwrite each other during the same commit.
 */
export function useCatalogUrlSync(
  filters: CatalogFilterState,
  setFilters: Dispatch<SetStateAction<CatalogFilterState>>,
  fixedCategory?: string,
) {
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const locationKey = `${pathname}?${query}`;
  const lastSynced = useRef(locationKey);
  // Read, not tracked, by the state effect: a path or category change is the URL effect's job,
  // and must not make the state effect write the previous page's filters back.
  // setSearchParams is included because its identity can change with the location.
  const latest = useRef({ fixedCategory, pathname, searchParams, setSearchParams });
  latest.current = { fixedCategory, pathname, searchParams, setSearchParams };

  useEffect(() => {
    if (locationKey === lastSynced.current) return;
    lastSynced.current = locationKey;
    setFilters(parseCatalogSearchParams(new URLSearchParams(query), fixedCategory));
  }, [fixedCategory, locationKey, query, setFilters]);

  useEffect(() => {
    const current = latest.current;
    const nextQuery = serializeCatalogFilters(filters, current.searchParams, current.fixedCategory).toString();
    const nextKey = `${current.pathname}?${nextQuery}`;
    if (nextKey === lastSynced.current) return;
    lastSynced.current = nextKey;
    current.setSearchParams(new URLSearchParams(nextQuery), { replace: true });
  }, [filters]);
}
