import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { DotsThreeVertical as MoreIcon } from '@phosphor-icons/react';
import { Alert, Box, IconButton, ListItemIcon, Menu, MenuItem, Paper, Stack, Typography } from '@mui/material';
import NoRecordsIcon from '@mui/icons-material/ContentPasteSearchOutlined';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { EmptyState } from '../EmptyState/EmptyState';
import { Skeleton } from '../../../core/components/Skeleton/Skeleton';
import { renderCell } from './ReportTable';
import { isControlClick } from './reportUtils';
import type { GridCardRenderer, ReportColumn, ReportRow, RowAction } from './reportTypes';

interface ReportGridProps<T extends ReportRow> {
  columns: ReportColumn<T>[];
  rows: T[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  emptyMessage?: string;
  rowActions: RowAction<T>[];
  onRowAction: (action: RowAction<T>, row: T) => void;
  /** Runs when a card is clicked (or Enter on a focused card). */
  onRowClick?: (row: T) => void;
  /** Stretch to the parent's height. */
  fill?: boolean;
  skeletonCount: number;
  /** The page's own card design; default is the built-in card below. */
  renderCard?: GridCardRenderer<T>;
  gutter: number | { xs: number; md: number };
}

/** Grid view of a Report: one card per row. First column is the card title; row actions sit in a ⋮ menu. */
export function ReportGrid<T extends ReportRow>(props: ReportGridProps<T>) {
  const { columns, rows, rowActions } = props;
  const [menu, setMenu] = useState<{ anchor: HTMLElement; row: T } | null>(null);
  const [titleColumn, ...detailColumns] = columns;

  const box = { p: 2, px: props.gutter, ...(props.fill ? { flex: 1 } : {}) };

  if (props.error) {
    return (
      <Box sx={box}>
        <Alert severity="error" action={<Button kind={ButtonType.TEXT} size="small" onClick={props.onRetry}>Retry</Button>}>
          {props.error}
        </Alert>
      </Box>
    );
  }
  if (rows.length === 0 && !props.loading) {
    return (
      <Box sx={{ ...box, display: 'grid', placeItems: 'center', minHeight: props.fill ? 360 : undefined }}>
        <EmptyState
          icon={<NoRecordsIcon />}
          title="No records found"
          description={props.emptyMessage ?? 'Nothing matches the current search and filters.'}
        />
      </Box>
    );
  }

  const cards =
    rows.length === 0
      ? Array.from({ length: props.skeletonCount }, (_, i) => (
          <Paper key={i} variant="outlined" sx={{ p: 1.5 }} aria-hidden>
            <Skeleton variant="text" height={22} width="60%" />
            <Skeleton variant="text" height={18} width="90%" />
            <Skeleton variant="text" height={18} width="80%" />
          </Paper>
        ))
      : rows.map((row) => {
          const actions = rowActions.filter((action) => !action.hidden?.(row));
          const menuButton: ReactNode = actions.length > 0 && (
            <IconButton
              aria-label="Actions"
              aria-haspopup="menu"
              sx={{ color: 'text.secondary', m: '-4px' }}
              onClick={(e) => {
                e.stopPropagation(); // open the menu, not the row
                setMenu({ anchor: e.currentTarget, row });
              }}
            >
              <MoreIcon />
            </IconButton>
          );
          const click = props.onRowClick && {
            onClick: (e: MouseEvent) => !isControlClick(e.target) && props.onRowClick?.(row),
            onKeyDown: (e: KeyboardEvent) => e.key === 'Enter' && e.target === e.currentTarget && props.onRowClick?.(row),
            tabIndex: 0,
            sx: { cursor: 'pointer' },
          };
          if (props.renderCard) return <Box key={row.id} {...click}>{props.renderCard(row, menuButton)}</Box>;
          return (
            <Paper
              key={row.id}
              variant="outlined"
              {...click}
              sx={{ p: 1.5, cursor: click ? 'pointer' : undefined, '&:hover': { borderColor: 'primary.main' } }}
            >
              <Stack direction="row" alignItems="flex-start" spacing={1} sx={{ mb: 1 }}>
                <Typography component="div" sx={{ flex: 1, fontWeight: 600, fontSize: 14, minWidth: 0, overflowWrap: 'anywhere' }}>
                  {titleColumn ? renderCell(titleColumn, row) : row.id}
                </Typography>
                {menuButton}
              </Stack>
              <Stack spacing={0.75}>
                {detailColumns.map((column) => (
                  <Stack key={column.key} direction="row" spacing={1} justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                      {column.title}
                    </Typography>
                    <Box sx={{ fontSize: 13, textAlign: 'right', minWidth: 0, overflowWrap: 'anywhere' }}>
                      {renderCell(column, row)}
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          );
        });

  return (
    <Box sx={box}>
      <Box
        aria-busy={rows.length === 0 && props.loading}
        sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}
      >
        {cards}
      </Box>

      <Menu
        anchorEl={menu?.anchor}
        open={!!menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {menu &&
          rowActions
            .filter((action) => !action.hidden?.(menu.row))
            .map((action) => (
              <MenuItem
                key={action.key}
                onClick={() => {
                  setMenu(null);
                  props.onRowAction(action, menu.row);
                }}
              >
                {action.icon && <ListItemIcon sx={{ fontSize: 18 }}>{action.icon}</ListItemIcon>}
                {action.label}
              </MenuItem>
            ))}
      </Menu>
    </Box>
  );
}
