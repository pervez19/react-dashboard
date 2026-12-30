import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import {
  Alert,
  Box,
  Checkbox,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import NoRecordsIcon from '@mui/icons-material/ContentPasteSearchOutlined';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';
import { EmptyState } from '../EmptyState/EmptyState';
import { Skeleton } from '../../../core/components/Skeleton/Skeleton';
import { TooltipPopup } from '../../../core/components/TooltipPopup/TooltipPopup';
import { BADGE_COLORS, dangerHoverSx, formatValue, isControlClick, readValue, rowIconSx } from './reportUtils';
import type { BulkAction, ReportColumn, ReportRow, ReportSort, RowAction } from './reportTypes';
import { StatusBadge } from '../StatusBadge/StatusBadge';

interface ReportTableProps<T extends ReportRow> {
  columns: ReportColumn<T>[];
  rows: T[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  emptyMessage?: string;

  sort: ReportSort | null;
  onSort: (sort: ReportSort) => void;

  selectable: boolean;
  selectedIds: (number | string)[];
  onSelectionChange: (ids: (number | string)[]) => void;

  rowActions: RowAction<T>[];
  onRowAction: (action: RowAction<T>, row: T) => void;
  /** Runs when a row is clicked (or Enter on a focused row). */
  onRowClick?: (row: T) => void;
  bulkActions: BulkAction<T>[];
  onBulkAction: (action: BulkAction<T>) => void;
  /** Stretch to the parent's height; the empty / loading / error state is centred in the space. */
  fill?: boolean;
  /** Placeholder rows shown on first load: the page size, so the shimmer is as tall as the data will be. */
  skeletonRowCount: number;
  /** Padding before the first and after the last column, matching the toolbar and footer. */
  gutter?: number | { xs: number; md: number };
}

/** Heading and cells share one alignment: the column's own, else numbers and money on the right. */
const alignOf = <T,>(column: ReportColumn<T>) =>
  column.align ?? (column.type === 'number' || column.type === 'currency' ? 'right' : 'left');

export function renderCell<T extends ReportRow>(column: ReportColumn<T>, row: T): ReactNode {
  if (column.render) return column.render(row);
  const text = formatValue(column, row);
  if (column.type === 'badge' && text) {
    const raw = String(readValue(row, column.key));
    const color = column.badgeColors?.[raw] ?? BADGE_COLORS[raw] ?? 'default';
    return <StatusBadge label={text} color={color} />;
  }
  return text || '—';
}

export function ReportTable<T extends ReportRow>(props: ReportTableProps<T>) {
  const { columns, rows, selectable, selectedIds, onSelectionChange, rowActions, bulkActions, sort } = props;
  const showBulkBar = selectedIds.length > 0 && bulkActions.length > 0;

  const allSelected = rows.length > 0 && rows.every((row) => selectedIds.includes(row.id));
  const someSelected = rows.some((row) => selectedIds.includes(row.id));

  const toggleAll = () => onSelectionChange(allSelected ? [] : rows.map((row) => row.id));
  const toggleRow = (id: number | string) =>
    onSelectionChange(selectedIds.includes(id) ? selectedIds.filter((s) => s !== id) : [...selectedIds, id]);

  // Click a column: sort ascending; click it again: descending.
  const sortBy = (key: string) =>
    props.onSort({ sortBy: key, sortDirection: sort?.sortBy === key && sort.sortDirection === 'ASC' ? 'DESC' : 'ASC' });

  // Shown under the column headings instead of rows.
  let state: ReactNode = null;
  if (props.error) {
    state = (
      <Alert
        severity="error"
        action={
          <Button kind={ButtonType.TEXT} size="small" onClick={props.onRetry}>
            Retry
          </Button>
        }
      >
        {props.error}
      </Alert>
    );
  } else if (rows.length === 0 && !props.loading) {
    state = (
      <EmptyState
        icon={<NoRecordsIcon />}
        title="No records found"
        description={props.emptyMessage ?? 'Nothing matches the current search and filters.'}
      />
    );
  }

  // First load: one shimmering placeholder row per expected row, under the real column headings.
  const firstLoad = !props.error && rows.length === 0 && props.loading;
  const cellCount = columns.length + (selectable ? 1 : 0) + (rowActions.length > 0 ? 1 : 0);
  const skeletonRows = Array.from({ length: props.skeletonRowCount }, (_, r) => (
    <TableRow key={r}>
      {Array.from({ length: cellCount }, (_, c) => (
        <TableCell key={c}><Skeleton variant="text" height={20} width={c === 0 ? '90%' : '80%'} /></TableCell>
      ))}
    </TableRow>
  ));

  const body = firstLoad
    ? skeletonRows
    : state
    ? null
    : rows.map((row) => (
        <TableRow
          key={row.id}
          hover
          selected={selectedIds.includes(row.id)}
          onClick={props.onRowClick && ((e: MouseEvent) => !isControlClick(e.target) && props.onRowClick?.(row))}
          onKeyDown={props.onRowClick && ((e: KeyboardEvent) => e.key === 'Enter' && e.target === e.currentTarget && props.onRowClick?.(row))}
          tabIndex={props.onRowClick ? 0 : undefined}
          // Row actions appear on hover or keyboard focus; always shown on touch screens (no hover there).
          sx={{
            cursor: props.onRowClick ? 'pointer' : undefined,
            '& .row-actions': { opacity: 0 },
            '&:hover .row-actions, &:focus-within .row-actions': { opacity: 1 },
            '@media (hover: none)': { '& .row-actions': { opacity: 1 } },
          }}
        >
          {selectable && (
            // Ticking the box selects the row; it must not also open it.
            <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
              <Checkbox
                size="small"
                checked={selectedIds.includes(row.id)}
                onChange={() => toggleRow(row.id)}
                slotProps={{ input: { 'aria-label': `Select row ${row.id}` } }}
              />
            </TableCell>
          )}
          {columns.map((column) => (
            <TableCell
              key={column.key}
              align={alignOf(column)}
            >
              {renderCell(column, row)}
            </TableCell>
          ))}
          {rowActions.length > 0 && (
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
              <Stack className="row-actions" direction="row" spacing={0.5} justifyContent="flex-end">
                {rowActions
                  .filter((action) => !action.hidden?.(row))
                  .map((action) =>
                    action.icon ? (
                      <TooltipPopup key={action.key} content={action.label}>
                        <IconButton
                          size="small"
                          aria-label={action.label}
                          sx={{ ...rowIconSx, ...(action.color === 'error' && dangerHoverSx) }}
                          onClick={() => props.onRowAction(action, row)}
                        >
                          {action.icon}
                        </IconButton>
                      </TooltipPopup>
                    ) : (
                      <Button
                        key={action.key}
                        kind={SOFT_BUTTON_TYPE}
                        size="small"
                        color={action.color ?? 'primary'}
                        onClick={() => props.onRowAction(action, row)}
                      >
                        {action.label}
                      </Button>
                    ),
                  )}
              </Stack>
            </TableCell>
          )}
        </TableRow>
      ));

  return (
    <Box sx={props.fill ? { flex: 1, display: 'flex', flexDirection: 'column' } : undefined}>
      {/* Report's data area scrolls, both ways; a second scroll box here would stop the headings from sticking. */}
      <TableContainer sx={{ overflow: 'visible' }}>
        <Table
          size="small"
          sx={{
            minWidth: 640,
            borderCollapse: 'separate', // collapsed borders would scroll away from the sticky headings
            '& thead': { position: 'sticky', top: 0, zIndex: 2, bgcolor: 'background.paper' },
            '& td, & th': { borderColor: 'divider' },
            '& td': { py: 0.75, fontSize: 13 },
            // Same row height on every table: a row with action buttons (30px button + 12px padding + 1px border).
            '& tbody tr': { height: 43 },
            '& td:first-of-type, & th:first-of-type': { pl: props.gutter ?? 2 },
            '& td:last-of-type, & th:last-of-type': { pr: props.gutter ?? 2 },
            '& th': { py: 1, color: 'text.secondary', fontWeight: 600, fontSize: 12.5, whiteSpace: 'nowrap' },
            // On the row, not the cells, so hidden headings (while rows are selected) keep the background.
            '& thead tr': { bgcolor: 'action.hover' },
            // Line above the header, matching the one below it.
            '& thead th': { borderTop: 1, borderTopColor: 'divider' },
          }}
        >
          <TableHead>
            <TableRow>
              {selectable && (
                <TableCell padding="checkbox" sx={{ position: 'relative' }}>
                  <Checkbox
                    size="small"
                    checked={allSelected}
                    indeterminate={someSelected && !allSelected}
                    onChange={toggleAll}
                    disabled={rows.length === 0}
                    slotProps={{ input: { 'aria-label': 'Select all rows' } }}
                  />
                  {/* While rows are selected, the count and bulk actions cover the headings. The headings stay
                      (invisible) so the column widths, and so the row heights, do not change. */}
                  {showBulkBar && (
                    <Stack
                      direction="row"
                      spacing={2}
                      alignItems="center"
                      sx={{ position: 'absolute', top: 0, bottom: 0, left: '100%', pl: 2, zIndex: 1 }}
                    >
                      <Box component="span" sx={{ mr: 1, fontWeight: 500 }}>{selectedIds.length} selected</Box>
                      {bulkActions.map((action) => (
                        <Button
                          key={action.key}
                          kind={ButtonType.TEXT}
                          startIcon={action.icon}
                          onClick={() => props.onBulkAction(action)}
                          sx={{ fontWeight: 500 }}
                        >
                          {action.label}
                        </Button>
                      ))}
                    </Stack>
                  )}
                </TableCell>
              )}
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  align={alignOf(column)}
                  sortDirection={sort?.sortBy === column.key ? (sort.sortDirection === 'ASC' ? 'asc' : 'desc') : false}
                  sx={showBulkBar ? { visibility: 'hidden' } : undefined}
                >
                  {column.sortable ? (
                    <TableSortLabel
                      active={sort?.sortBy === column.key}
                      direction={sort?.sortBy === column.key && sort.sortDirection === 'ASC' ? 'asc' : 'desc'}
                      onClick={() => sortBy(column.key)}
                    >
                      {column.title}
                    </TableSortLabel>
                  ) : (
                    column.title
                  )}
                </TableCell>
              ))}
              {/* No visible heading; screen readers still get "Actions". */}
              {rowActions.length > 0 && <TableCell aria-label="Actions" />}
            </TableRow>
          </TableHead>
          <TableBody aria-busy={firstLoad} aria-label={firstLoad ? 'Loading' : undefined}>{body}</TableBody>
        </Table>
      </TableContainer>
      {state && (
        <Box sx={{ p: 2, flex: 1, display: 'grid', placeItems: 'center', minHeight: props.fill ? 360 : undefined }}>
          {state}
        </Box>
      )}
    </Box>
  );
}
