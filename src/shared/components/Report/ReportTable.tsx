import type { ReactNode } from 'react';
import {
  Alert,
  Box,
  Checkbox,
  Chip,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tooltip,
} from '@mui/material';
import NoRecordsIcon from '@mui/icons-material/ContentPasteSearchOutlined';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { EmptyState } from '../EmptyState/EmptyState';
import { Skeleton } from '../../../core/components/Skeleton/Skeleton';
import { BADGE_COLORS, formatValue, readValue } from './reportUtils';
import type { ReportColumn, ReportRow, ReportSort, RowAction } from './reportTypes';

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
  /** Stretch to the parent's height; the empty / loading / error state is centred in the space. */
  fill?: boolean;
  /** Placeholder rows shown on first load: the page size, so the shimmer is as tall as the data will be. */
  skeletonRowCount: number;
  /** Padding before the first and after the last column, matching the toolbar and footer. */
  gutter?: number | { xs: number; md: number };
}

function renderCell<T extends ReportRow>(column: ReportColumn<T>, row: T): ReactNode {
  if (column.render) return column.render(row);
  const text = formatValue(column, row);
  if (column.type === 'badge' && text) {
    const raw = String(readValue(row, column.key));
    const color = column.badgeColors?.[raw] ?? BADGE_COLORS[raw] ?? 'default';
    return <Chip label={text} color={color} size="small" variant="outlined" sx={{ height: 20, fontSize: 11.5 }} />;
  }
  return text || '—';
}

export function ReportTable<T extends ReportRow>(props: ReportTableProps<T>) {
  const { columns, rows, selectable, selectedIds, onSelectionChange, rowActions, sort } = props;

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
        <TableRow key={row.id} hover selected={selectedIds.includes(row.id)}>
          {selectable && (
            <TableCell padding="checkbox">
              <Checkbox
                checked={selectedIds.includes(row.id)}
                onChange={() => toggleRow(row.id)}
                slotProps={{ input: { 'aria-label': `Select row ${row.id}` } }}
              />
            </TableCell>
          )}
          {columns.map((column) => (
            <TableCell
              key={column.key}
              align={column.type === 'number' || column.type === 'currency' ? 'right' : 'left'}
            >
              {renderCell(column, row)}
            </TableCell>
          ))}
          {rowActions.length > 0 && (
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                {rowActions
                  .filter((action) => !action.hidden?.(row))
                  .map((action) =>
                    action.icon ? (
                      <Tooltip key={action.key} title={action.label}>
                        <IconButton
                          size="small"
                          color={action.color ?? 'inherit'}
                          aria-label={action.label}
                          onClick={() => props.onRowAction(action, row)}
                        >
                          {action.icon}
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <Button
                        key={action.key}
                        kind={ButtonType.TEXT}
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
      {/* Wide tables scroll sideways on small screens instead of squeezing the columns. */}
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table
          size="small"
          sx={{
            minWidth: 640,
            '& td, & th': { borderColor: 'divider' },
            '& td': { py: 0.75, fontSize: 13 },
            '& td:first-of-type, & th:first-of-type': { pl: props.gutter ?? 2 },
            '& td:last-of-type, & th:last-of-type': { pr: props.gutter ?? 2 },
            '& th': { py: 1, bgcolor: 'action.hover', color: 'text.secondary', fontWeight: 600, fontSize: 12.5, whiteSpace: 'nowrap' },
          }}
        >
          <TableHead>
            <TableRow>
              {selectable && (
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected && !allSelected}
                    onChange={toggleAll}
                    disabled={rows.length === 0}
                    slotProps={{ input: { 'aria-label': 'Select all rows' } }}
                  />
                </TableCell>
              )}
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  sortDirection={sort?.sortBy === column.key ? (sort.sortDirection === 'ASC' ? 'asc' : 'desc') : false}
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
              {rowActions.length > 0 && <TableCell align="right">Actions</TableCell>}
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
