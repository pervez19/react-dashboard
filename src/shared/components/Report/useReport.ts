import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeApiError } from '../../../core/interceptors/errorInterceptor';
import { buildParams, defaultMapResponse } from './reportUtils';
import type { FilterValues, ReportConfig, ReportRow, ReportSort } from './reportTypes';

interface LoadResult<T> {
  rows: T[];
  total: number;
  loading: boolean;
  error: string | null;
}

/**
 * State and data loading of a Report: page, page size, search, filters and sort.
 * Every change loads the matching page from the server; changing search/filters/sort/size goes back to page 0.
 */
export function useReport<T extends ReportRow>(config: ReportConfig<T>) {
  const paginate = config.pagination?.enabled ?? true;
  const [page, setPage] = useState(0);
  const [size, setSizeState] = useState(config.pagination?.defaultPageSize ?? 10);
  const [search, setSearchState] = useState('');
  const [filters, setFiltersState] = useState<FilterValues>({});
  const [sort, setSortState] = useState<ReportSort | null>(config.defaultSort ?? null);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<LoadResult<T>>({ rows: [], total: 0, loading: true, error: null });

  // Pages usually write the config inline, so it is a new object on every render.
  // Keep the latest one in a ref and reload only when the values below change.
  const configRef = useRef(config);
  configRef.current = config;
  const extraParamsKey = JSON.stringify(config.params ?? {});

  useEffect(() => {
    const { fetch, mapResponse = defaultMapResponse<T>, params: extra } = configRef.current;
    const params = buildParams({ page, size, search, sort, filters, extra, paginate });
    const controller = new AbortController();

    setResult((current) => ({ ...current, loading: true, error: null }));
    fetch(params, controller.signal).then(
      (body) => {
        if (controller.signal.aborted) return;
        const data = mapResponse(body);
        setResult({ rows: data.content, total: data.totalElements, loading: false, error: null });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setResult((current) => ({ ...current, loading: false, error: normalizeApiError(error).message }));
      },
    );
    return () => controller.abort();
  }, [page, size, search, sort, filters, paginate, extraParamsKey, config.reloadKey, reloadCount]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(0);
  }, []);

  const setFilters = useCallback((values: FilterValues) => {
    setFiltersState(values);
    setPage(0);
  }, []);

  const setSort = useCallback((value: ReportSort | null) => {
    setSortState(value);
    setPage(0);
  }, []);

  const setSize = useCallback((value: number) => {
    setSizeState(value);
    setPage(0);
  }, []);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return {
    ...result,
    page,
    size,
    search,
    filters,
    sort,
    paginate,
    setPage,
    setSize,
    setSearch,
    setFilters,
    setSort,
    reload,
  };
}

export type ReportState<T extends ReportRow> = ReturnType<typeof useReport<T>>;
