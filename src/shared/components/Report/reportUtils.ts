import { CONTROL_HEIGHT, CONTROL_RADIUS, INPUT_GRADIENT, INPUT_SHADOW, PRESS_TRANSLATE, SOFT_PRESSED_SHADOW, USE_GLOSSY_THEME } from '../../../core/constants/themeConstants';
import type { ChipProps } from '@mui/material';
import type { Page } from '../../types/sharedTypes';
import type { FilterValues, ReportColumn, ReportParams, ReportSort } from './reportTypes';

/** Default chip colours for status-like values. A column can override them with `badgeColors`. */
export const BADGE_COLORS: Record<string, ChipProps['color']> = {
  ACTIVE: 'success',
  INACTIVE: 'default',
  SUSPENDED: 'error',
  PLANNED: 'info',
  ONGOING: 'primary',
  COMPLETED: 'success',
  ON_HOLD: 'warning',
  CANCELLED: 'error',
  REMOVED: 'default',
  CREATE: 'success',
  UPDATE: 'info',
  DELETE: 'error',
  ASSIGN: 'primary',
  UNASSIGN: 'warning',
};

// Enum values that are abbreviations and must stay upper case.
const ACRONYMS = new Set(['NGO']);

/** "ON_HOLD" -> "On hold"; acronyms like "NGO" stay as they are. */
export function humanize(value: string): string {
  if (ACRONYMS.has(value)) return value;
  const words = value.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Builds select options from enum values: ['ON_HOLD'] -> [{ label: 'On hold', value: 'ON_HOLD' }]. */
export function enumOptions(values: readonly string[]) {
  return values.map((value) => ({ label: humanize(value), value }));
}

export function readValue(row: object, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
// "2025-03-01" strings are calendar dates: format them in UTC so they never shift by a day.
const plainDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const numberFormat = new Intl.NumberFormat();
const moneyFormat = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The plain text of a cell; used for display and for CSV export. Empty values become "". */
export function formatValue<T>(column: ReportColumn<T>, row: T): string {
  const value = readValue(row as object, column.key);
  if (value === null || value === undefined || value === '') return '';

  switch (column.type) {
    case 'date':
      return typeof value === 'string' ? plainDateFormat.format(new Date(value)) : dateFormat.format(new Date(Number(value)));
    case 'datetime':
      return dateTimeFormat.format(new Date(typeof value === 'string' ? value : Number(value)));
    case 'number':
      return numberFormat.format(Number(value));
    case 'currency':
      return moneyFormat.format(Number(value));
    case 'badge':
      return humanize(String(value));
    default:
      return String(value);
  }
}

/** Turns the report state into request parameters. Empty values are left out. */
export function buildParams(options: {
  page: number;
  size: number;
  search: string;
  sort: ReportSort | null;
  filters: FilterValues;
  extra?: Record<string, string | number | undefined>;
  paginate: boolean;
}): ReportParams {
  const params: ReportParams = {};
  if (options.paginate) {
    params.pageNo = options.page;
    params.pageSize = options.size;
  }
  if (options.search.trim()) params.search = options.search.trim();
  if (options.sort) {
    params.sortBy = options.sort.sortBy;
    params.sortDirection = options.sort.sortDirection;
  }
  for (const [name, value] of Object.entries(options.filters)) {
    const text = Array.isArray(value) ? value.join(',') : value;
    if (text !== '') params[name] = text;
  }
  for (const [name, value] of Object.entries(options.extra ?? {})) {
    if (value !== undefined && value !== '') params[name] = value;
  }
  return params;
}

/**
 * For APIs that filter on a moment (epoch milliseconds) instead of a calendar date: turns the days a `dateRange` filter
 * sends as `keyFrom` / `keyTo` into the first and last millisecond of those days in the user's own time zone.
 */
export function dayRangeToEpoch(params: ReportParams, key: string): ReportParams {
  const result = { ...params };
  const from = params[`${key}From`];
  const to = params[`${key}To`];
  // Without a zone, "2026-12-30T00:00:00" is read as local time (a bare "2026-12-30" would be UTC).
  if (from) result[`${key}From`] = new Date(`${from}T00:00:00`).getTime();
  if (to) result[`${key}To`] = new Date(`${to}T23:59:59.999`).getTime();
  return result;
}

/** Default response mapper: the fetch already returns a Page. Anything else is treated as empty. */
export function defaultMapResponse<T>(body: unknown): Page<T> {
  const page = body as Partial<Page<T>> | null;
  const content = Array.isArray(page?.content) ? page.content : [];
  return {
    content,
    currentPage: page?.currentPage ?? 0,
    pageSize: page?.pageSize ?? content.length,
    totalPage: page?.totalPage ?? 1,
    totalRecord: page?.totalRecord ?? content.length,
  };
}

/** CSV text; values that a spreadsheet would run as a formula are prefixed with ' (CSV injection). */
export function toCsv<T>(columns: ReportColumn<T>[], rows: T[]): string {
  const escape = (text: string) => {
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = columns.map((c) => escape(c.title)).join(',');
  const lines = rows.map((row) => columns.map((c) => escape(formatValue(c, row))).join(','));
  return [header, ...lines].join('\r\n');
}

export function downloadCsv(fileName: string, csv: string): void {
  // The BOM makes Excel open UTF-8 files correctly.
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** A filter that opens a panel (date range, multi-select): looks like the outlined input filters next to it. */
export const filterButtonSx = (open: boolean) => ({
  height: CONTROL_HEIGHT,
  px: 1.25,
  gap: 1,
  border: 1,
  // Same border colour as MUI's outlined inputs.
  borderColor: open ? 'primary.main' : 'rgba(var(--mui-palette-common-onBackgroundChannel) / 0.23)',
  borderRadius: CONTROL_RADIUS,
  fontSize: 13,
  color: 'text.secondary',
  width: { xs: '100%', sm: 'auto' },
  justifyContent: 'flex-start',
  // Same raised look as the inputs; open shows a purple border.
  backgroundImage: INPUT_GRADIENT,
  boxShadow: INPUT_SHADOW,
  '&:hover': { borderColor: 'text.primary' },
  '&:active': { translate: PRESS_TRANSLATE, boxShadow: SOFT_PRESSED_SHADOW },
  '& svg': { fontSize: 18 },
});

/**
 * True when a click landed on a control inside a row or card (a toggle, link, button or input from a custom cell),
 * so the row should not also open.
 */
export const isControlClick = (target: EventTarget) =>
  target instanceof Element && !!target.closest('button, a, input, select, textarea, label, [role="button"], [role="switch"]');

/** Outlined icon button with the input look: toolbar icons (Filters, Refresh...) and row actions. Add width/height. */
export const iconToolSx = {
  border: 1, borderColor: 'divider', bgcolor: 'background.paper', color: 'text.secondary',
  backgroundImage: INPUT_GRADIENT,
  boxShadow: INPUT_SHADOW,
  '&:hover': { bgcolor: 'background.paper', color: 'primary.main', borderColor: 'primary.main' },
  '&:active': { translate: PRESS_TRANSLATE, boxShadow: SOFT_PRESSED_SHADOW },
} as const;

/** Delete / Remove icon (action colour 'error'): red border and icon on hover instead of purple. */
export const dangerHoverSx = USE_GLOSSY_THEME ? { '&:hover': { color: 'error.main', borderColor: 'error.main' } } : {};

/** Icon action in a table row: small outlined box (glossy theme) or a plain grey icon. */
export const rowIconSx = USE_GLOSSY_THEME ? { ...iconToolSx, width: 28, height: 28, '& svg': { fontSize: 16 } } : { color: 'text.secondary' };

/** The "⋯" actions button on a grid card. */
export const gridMenuSx = USE_GLOSSY_THEME ? { ...iconToolSx, width: 28, height: 28, '& svg': { fontSize: 18 } } : { color: 'text.secondary', m: '-4px' };
