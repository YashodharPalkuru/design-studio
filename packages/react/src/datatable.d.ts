import type * as React from 'react';
export type Column<R> = { key: string; label: string; numeric?: boolean; sortable?: boolean; /** Column filter in the toolbar. */ filter?: 'select'; filterOptions?: { value: string; label: string }[];
  /** false: always shown. */ hideable?: boolean; /** false: not matched by the search box. */ searchable?: boolean; width?: string | number;
  render?: (row: R) => React.ReactNode; accessor?: (row: R) => unknown; sortValue?: (row: R) => unknown; filterValue?: (row: R) => string; compare?: (a: unknown, b: unknown) => number };
export type Sort = { key: string; dir: 'asc' | 'desc' } | null;
type Key = string | number;
export declare function DataTable<R extends Record<string, any>>(p: {
  columns: Column<R>[]; rows?: R[]; caption: string; /** Default 'id'. Rows without a key fall back to their index in `rows` (dev warning). */ rowKey?: string | ((r: R) => Key); rowLabel?: (r: R) => string; rowHeader?: boolean;
  loading?: boolean; loadingRows?: number; error?: React.ReactNode | boolean; onRetry?: () => void; emptyTitle?: React.ReactNode; emptyBody?: React.ReactNode; noResultsTitle?: React.ReactNode;
  selectable?: boolean; selected?: Key[]; onSelectedChange?: (keys: Key[]) => void; bulkActions?: (rows: R[]) => React.ReactNode;
  sort?: Sort; defaultSort?: Sort; onSortChange?: (s: Sort) => void;
  searchable?: boolean; searchLabel?: string; query?: string; onQueryChange?: (q: string) => void; filters?: Record<string, string>; onFiltersChange?: (f: Record<string, string>) => void;
  page?: number; onPageChange?: (p: number) => void; pageSize?: number; defaultPageSize?: number; onPageSizeChange?: (n: number) => void; pageSizes?: number[];
  hiddenColumns?: string[]; defaultHiddenColumns?: string[]; onHiddenColumnsChange?: (keys: string[]) => void;
  /** Server-side: rows are already sorted/filtered/paged; give totalRows. */ manual?: boolean; totalRows?: number;
  /** auto: cards when the table is narrower than cardBreakpoint (600). */ layout?: 'auto' | 'table' | 'cards'; cardBreakpoint?: number;
  /** Sticky header scrolls inside this height. */ maxHeight?: string | number; keyboardNavigation?: boolean; toolbar?: React.ReactNode; className?: string }): React.ReactElement;
export declare function processRows<R>(rows: R[], columns: Column<R>[], o: { sort?: Sort; query?: string; filters?: Record<string, string>; page?: number; pageSize?: number }): { rows: R[]; filtered: R[]; total: number; pageCount: number; page: number };
export declare function compareValues(a: unknown, b: unknown): number;
