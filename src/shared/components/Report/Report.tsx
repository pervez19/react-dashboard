import { useEffect, useRef, useState } from 'react';
import { Box, Collapse, LinearProgress, MenuItem, Pagination, Paper, Stack, TextField, Typography, type SxProps, type Theme } from '@mui/material';
import { FULL_BLEED, PAGE_PADDING } from '../../../core/constants/appConstants';
import { useAuth } from '../../hooks/useAuth';
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog';
import { ReportToolbar } from './ReportToolbar';
import { ReportFilters } from './ReportFilters';
import { ReportTable } from './ReportTable';
import { ReportGrid } from './ReportGrid';
import { useReport } from './useReport';
import { downloadCsv, toCsv } from './reportUtils';
import type { ReportConfig, ReportRow, ToolbarTool } from './reportTypes';

interface PendingConfirm {
  message: string;
  run: () => void | Promise<unknown>;
}

const DEFAULT_CONFIRM = 'Are you sure? This cannot be undone.';

/**
 * Config-driven table with server-side paging, search, filters and sorting.
 * Every list in the app uses it; a page only provides the config (columns, API call, actions).
 */
export function Report<T extends ReportRow>({ config }: { config: ReportConfig<T> }) {
  const report = useReport(config);
  const { hasPermission } = useAuth();

  const [hiddenKeys, setHiddenKeys] = useState<string[]>(() =>
    config.columns.filter((c) => c.hidden).map((c) => c.key),
  );
  const [filtersOpen, setFiltersOpen] = useState(!!config.fullPage);
  const [selectedIds, setSelectedIds] = useState<(number | string)[]>([]);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<'list' | 'grid'>('list');

  // A new page of data means a new set of rows: drop the old selection.
  useEffect(() => setSelectedIds([]), [report.rows]);

  // Another page starts at its first row, not where the previous one was scrolled to.
  const dataRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (dataRef.current) dataRef.current.scrollTop = 0;
  }, [report.page]);

  const allowed = (permission?: string) => !permission || hasPermission(permission);
  const showTool = (tool: ToolbarTool) => !config.hideTools?.includes(tool);
  const headerActions = (config.headerActions ?? []).filter((a) => allowed(a.permission));
  const allRowActions = (config.rowActions ?? []).filter((a) => allowed(a.permission));
  // Clicking a row runs this action (default "view"), so it needs no button.
  const rowClickKey = config.rowClick === false ? undefined : (config.rowClick ?? 'view');
  const rowClickAction = allRowActions.find((a) => a.key === rowClickKey);
  const rowActions = allRowActions.filter((a) => a !== rowClickAction);
  const onRowClick = rowClickAction
    ? (row: T) => {
        if (!rowClickAction.hidden?.(row)) ask(rowClickAction.confirm, () => rowClickAction.onClick(row));
      }
    : undefined;
  const bulkActions = (config.bulkActions ?? []).filter((a) => allowed(a.permission));

  const visibleColumns = config.columns.filter((c) => !hiddenKeys.includes(c.key));
  const selectable = config.selectable ?? bulkActions.length > 0;
  const activeFilterCount = Object.values(report.filters).filter((v) => (Array.isArray(v) ? v.length > 0 : v !== '')).length;

  /** Runs an action; when it returns a promise, reloads the table after it finishes. */
  const run = async (action: () => void | Promise<unknown>) => {
    const result = action();
    if (!(result instanceof Promise)) {
      setConfirm(null);
      return;
    }
    setRunning(true);
    try {
      await result;
      report.reload();
    } catch {
      // The error interceptor has already shown the error message.
    } finally {
      setRunning(false);
      setConfirm(null);
    }
  };

  const ask = (confirmSetting: boolean | string | undefined, action: () => void | Promise<unknown>) => {
    if (!confirmSetting) {
      void run(action);
      return;
    }
    setConfirm({ message: typeof confirmSetting === 'string' ? confirmSetting : DEFAULT_CONFIRM, run: action });
  };

  const exportCsv = () =>
    downloadCsv(String(config.exportFileName || config.title || 'export'), toCsv(visibleColumns, report.rows));

  // The table always runs edge to edge (cancelling the page padding) and down to the bottom of the screen,
  // whether it has rows or not: on a list page, and as the last section of a details page.
  const fill = { flex: 1, display: 'flex', flexDirection: 'column' };
  const { x, y } = PAGE_PADDING;
  // Only the rows scroll. A list page is exactly as tall as the screen (minHeight: room for some rows on short screens);
  // on a details page the table grows with its rows, up to the height of the screen.
  const root: SxProps<Theme> = config.fullPage
    ? { ...fill, flex: 'none', minHeight: { xs: 640, md: 480 }, height: (t) => ({ xs: `calc(100dvh - ${t.spacing(y.xs * 2)})`, md: `calc(100dvh - ${t.spacing(y.md * 2)})` }) }
    : fill;
  const tableBox: SxProps<Theme> = config.fullPage
    ? { ...fill, minHeight: 0, mx: FULL_BLEED.mx, mb: { xs: -y.xs, md: -y.md }, border: 0, borderRadius: 0 }
    : { ...fill, flex: '1 0 auto', maxHeight: '100dvh', overflow: 'hidden', mx: FULL_BLEED.mx, mb: { xs: -y.xs, md: -y.md }, borderLeft: 0, borderRight: 0, borderBottom: 0, borderRadius: 0 };
  // Thin scrollbar, visible only while the mouse (or keyboard focus) is in the table. Its space is always reserved,
  // so the columns stay where they are when it appears.
  const dataBox: SxProps<Theme> = {
    ...fill,
    flex: '1 1 auto',
    minHeight: 0,
    overflow: 'auto',
    scrollbarWidth: 'thin',
    scrollbarGutter: 'stable',
    scrollbarColor: 'transparent transparent',
    '&:hover, &:focus-within': { scrollbarColor: (t) => `${(t.vars ?? t).palette.text.disabled} transparent` },
  };
  const gutter = x;

  const from = report.total === 0 ? 0 : report.page * report.size + 1;
  const to = Math.min((report.page + 1) * report.size, report.total);

  return (
    <Stack spacing={1.5} useFlexGap sx={root}>
      {(config.showToolbar ?? true) && (
        <ReportToolbar
          title={config.title}
          isPageTitle={!!config.fullPage}
          description={config.description}
          showSearch={showTool('search') && !!config.search && config.search.enabled !== false}
          searchPlaceholder={config.search?.placeholder}
          search={report.search}
          onSearch={report.setSearch}
          showFilters={showTool('filters') && (config.filters ?? []).length > 0}
          activeFilterCount={activeFilterCount}
          filtersOpen={filtersOpen}
          onToggleFilters={() => setFiltersOpen((open) => !open)}
          showColumns={showTool('columns')}
          columns={config.columns}
          hiddenKeys={hiddenKeys}
          onToggleColumn={(key) =>
            setHiddenKeys((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]))
          }
          onRefresh={showTool('refresh') ? report.reload : undefined}
          onExport={showTool('export') && config.exportFileName !== false && allowed(config.exportPermission) ? exportCsv : undefined}
          headerActions={headerActions}
          view={view}
          showViewToggle={showTool('view') && config.gridView !== false}
          onViewChange={(next) => {
            setView(next);
            setSelectedIds([]); // the grid has no selection
          }}
        />
      )}

      <Paper variant="outlined" sx={tableBox}>
        {config.filters && config.filters.length > 0 && (
          <Collapse in={filtersOpen || !showTool('filters')} sx={{ flexShrink: 0 }}>
            <ReportFilters filters={config.filters} applied={report.filters} onApply={report.setFilters} gutter={gutter} />
          </Collapse>
        )}

        {/* Thin bar while a new page loads over the old rows; same height when idle so nothing jumps. */}
        <Box sx={{ height: 4, flexShrink: 0 }}>
          {report.loading && report.rows.length > 0 && <LinearProgress aria-label="Loading" />}
        </Box>

        <Box ref={dataRef} sx={dataBox}>
          {view === 'grid' ? (
            <ReportGrid
              columns={visibleColumns}
              rows={report.rows}
              loading={report.loading}
              error={report.error}
              onRetry={report.reload}
              emptyMessage={config.emptyMessage}
              rowActions={rowActions}
              onRowAction={(action, row) => ask(action.confirm, () => action.onClick(row))}
              onRowClick={onRowClick}
              fill
              skeletonCount={report.paginate ? report.size : 10}
              gutter={gutter}
              renderCard={config.gridView ? config.gridView.renderCard : undefined}
            />
          ) : (
            <ReportTable
              columns={visibleColumns}
              rows={report.rows}
              loading={report.loading}
              error={report.error}
              onRetry={report.reload}
              emptyMessage={config.emptyMessage}
              sort={report.sort}
              onSort={report.setSort}
              selectable={selectable}
              selectedIds={selectedIds}
              onSelectionChange={setSelectedIds}
              rowActions={rowActions}
              onRowAction={(action, row) => ask(action.confirm, () => action.onClick(row))}
              onRowClick={onRowClick}
              bulkActions={bulkActions}
              onBulkAction={(action) => {
                const rows = report.rows.filter((row) => selectedIds.includes(row.id));
                ask(action.confirm, () => action.onClick(rows));
              }}
              fill
              skeletonRowCount={report.paginate ? report.size : 10}
              gutter={gutter}
            />
          )}
        </Box>

        {report.paginate && (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            justifyContent="space-between"
            alignItems="center"
            sx={{ flexShrink: 0, px: gutter, py: 0.75, borderTop: 1, borderColor: 'divider' }}
          >
            <Typography variant="body2" color="text.secondary">
              Showing {from}–{to} of {report.total}
            </Typography>
            <Stack direction="row" spacing={2} alignItems="center">
              <TextField
                select
                size="small"
                margin="none"
                fullWidth={false}
                value={report.size}
                onChange={(event) => report.setSize(Number(event.target.value))}
                slotProps={{ select: { SelectDisplayProps: { 'aria-label': 'Rows per page' } } }}
                sx={{ width: 110 }}
              >
                {(config.pagination?.pageSizeOptions ?? [10, 20, 50, 100]).map((n) => (
                  <MenuItem key={n} value={n}>{n} / page</MenuItem>
                ))}
              </TextField>
              <Pagination
                size="small"
                shape="rounded"
                count={Math.max(1, Math.ceil(report.total / report.size))}
                page={report.page + 1}
                onChange={(_event, page) => report.setPage(page - 1)}
              />
            </Stack>
          </Stack>
        )}
      </Paper>

      <ConfirmDialog
        open={!!confirm}
        message={confirm?.message ?? ''}
        loading={running}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && void run(confirm.run)}
      />
    </Stack>
  );
}
