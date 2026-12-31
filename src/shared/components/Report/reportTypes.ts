import type { ReactNode } from 'react';
import type { ChipProps } from '@mui/material';
import type { Page } from '../../types/sharedTypes';

/** Every row needs an `id` (used for selection and React keys). */
export interface ReportRow {
  id: number | string;
}

export type ColumnType = 'text' | 'badge' | 'date' | 'datetime' | 'number' | 'currency';

export interface ReportColumn<T> {
  /** Field of the row to show, and the `sortBy` value sent to the server. */
  key: string;
  title: string;
  type?: ColumnType;
  sortable?: boolean;
  /** Heading and cells. Default: 'right' for number and currency columns, 'left' for the rest. */
  align?: 'left' | 'center' | 'right';
  /** Hidden at first; the user can show it from the column menu. */
  hidden?: boolean;
  /** Chip colours for `badge` columns, e.g. { ACTIVE: 'success' }. Falls back to BADGE_COLORS. */
  badgeColors?: Record<string, ChipProps['color']>;
  /** Custom cell content. CSV export still uses the plain value. */
  /**
   * Custom cell content (a toggle, a styled date, an avatar...), in list and grid view.
   * Clicks on controls inside it (switch, button, link, input) do not open the row.
   */
  render?: (row: T) => ReactNode;
}

export type FilterType = 'text' | 'select' | 'multiSelect' | 'date' | 'dateRange' | 'numberRange' | 'boolean';

export interface FilterOption {
  label: string;
  value: string;
}

/**
 * Request parameters a filter sends:
 *   text, select, date, boolean -> `key`
 *   multiSelect                 -> `key` as a comma-separated list
 *   dateRange                   -> `keyFrom`, `keyTo`
 *   numberRange                 -> `keyMin`, `keyMax`
 */
export interface ReportFilter {
  key: string;
  label: string;
  type: FilterType;
  options?: FilterOption[];
  /** Shown at the start of the filter. Default: an icon for the filter type. */
  icon?: ReactNode;
}

/** Filter values by request parameter name. */
export type FilterValues = Record<string, string | string[]>;

/** Everything sent to the server: pageNo, pageSize, search, sortBy, sortDirection, filters and extra params. */
export type ReportParams = Record<string, string | number>;

export type SortDirection = 'ASC' | 'DESC';

export interface ReportSort {
  sortBy: string;
  sortDirection: SortDirection;
}

/** A built-in toolbar item. `search` is the search box, `view` is the list / grid pair. */
export type ToolbarTool = 'search' | 'filters' | 'view' | 'refresh' | 'columns' | 'export';

/** A button above the table, e.g. "Create partner". */
export interface HeaderAction {
  key: string;
  label: string;
  icon?: ReactNode;
  /** Hidden when the user lacks this permission. */
  permission?: string;
  /** 'icon': a square icon button next to Refresh, Columns...; needs `icon`, and `label` becomes its tooltip. */
  variant?: 'contained' | 'outlined' | 'text' | 'icon';
  onClick: () => void;
}

/** A button on each row, e.g. View / Edit / Delete. */
export interface RowAction<T> {
  key: string;
  label: string;
  icon?: ReactNode;
  permission?: string;
  color?: 'primary' | 'error' | 'inherit';
  /** Ask before running. `true` uses a default question. */
  confirm?: boolean | string;
  /** Hide the action for some rows only. */
  hidden?: (row: T) => boolean;
  /** When it returns a promise, the table reloads after it resolves. */
  onClick: (row: T) => void | Promise<unknown>;
}

/** A button shown while rows are selected; gets the selected rows. */
export interface BulkAction<T> {
  key: string;
  /** Tooltip when there is an icon, otherwise the button text. */
  label: string;
  /** Shown as an icon button in the table heading while rows are selected. */
  icon?: ReactNode;
  permission?: string;
  confirm?: boolean | string;
  onClick: (rows: T[]) => void | Promise<unknown>;
}

/**
 * Draws one card of the grid view. `actions` is the ⋮ button with the row actions
 * (false when the row has none): place it anywhere in the card.
 */
export type GridCardRenderer<T> = (row: T, actions: ReactNode) => ReactNode;

export interface ReportConfig<T extends ReportRow> {
  title?: string;
  description?: string;
  /** The report is the whole page: the title is the page's h1, filters start open and the table fills the page height. */
  fullPage?: boolean;

  /** Loads one page. Receives every parameter; returns the page (or any body `mapResponse` understands). */
  fetch: (params: ReportParams, signal: AbortSignal) => Promise<unknown>;
  /** Turns the fetch result into a Page. Default: the result already is a Page (API.md shape). */
  mapResponse?: (body: unknown) => Page<T>;
  /** Fixed parameters sent with every request, e.g. { status: 'ACTIVE' }. */
  params?: Record<string, string | number | undefined>;

  columns: ReportColumn<T>[];
  filters?: ReportFilter[];
  search?: { enabled?: boolean; placeholder?: string };
  pagination?: { enabled?: boolean; defaultPageSize?: number; pageSizeOptions?: number[] };
  defaultSort?: ReportSort;

  headerActions?: HeaderAction[];
  rowActions?: RowAction<T>[];
  /**
   * Key of the row action that runs when a row (or grid card) is clicked; that action gets no button of its own.
   * Default 'view'. `false`: rows are not clickable and every action keeps its button.
   */
  rowClick?: string | false;
  bulkActions?: BulkAction<T>[];

  /** Show checkboxes. Default: on when there are bulk actions. */
  selectable?: boolean;
  /** Show the toolbar (search, refresh, columns, export, header actions). Default true. */
  showToolbar?: boolean;
  /**
   * Built-in toolbar items to leave out, e.g. ['refresh', 'export']. Default: all are shown.
   * Without the 'filters' button the filter row is always open. Add your own buttons with `headerActions`.
   */
  hideTools?: ToolbarTool[];
  /** CSV export of the current page. Default true; the value is the file name without ".csv". */
  exportFileName?: string | false;
  /** Permission needed to see the export button. */
  exportPermission?: string;
  emptyMessage?: string;
  /** Change this number to make the table reload (e.g. after a dialog saved something). */
  reloadKey?: number;
  /**
   * Grid view (list / grid buttons in the toolbar). On by default.
   * `false` hides the buttons; `renderCard` replaces the built-in card with your own design.
   */
  gridView?: false | { renderCard?: GridCardRenderer<T> };
}
