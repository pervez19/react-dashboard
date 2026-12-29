import { useState } from 'react';
import {
  Badge, Box, Checkbox, IconButton, InputAdornment, ListItemText, Menu, MenuItem, Stack, TextField, Typography
} from '@mui/material';
import { MagnifyingGlass as SearchIcon } from '@phosphor-icons/react';
import ClearIcon from '@mui/icons-material/Close';
import RefreshIcon from '@mui/icons-material/Refresh';
import FilterListIcon from '@mui/icons-material/FilterList';
import ViewColumnIcon from '@mui/icons-material/ViewColumnOutlined';
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined';
import ListViewIcon from '@mui/icons-material/FormatListBulleted';
import GridViewIcon from '@mui/icons-material/GridViewOutlined';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { TooltipPopup } from '../../../core/components/TooltipPopup/TooltipPopup';
import { CONTROL_HEIGHT, GLOSSY_TEXT } from '../../../core/constants/themeConstants';
import { iconToolSx } from './reportUtils';
import type { HeaderAction, ReportColumn } from './reportTypes';

/** Square, outlined icon buttons next to the search box. */
const toolSx = { ...iconToolSx, width: CONTROL_HEIGHT, height: CONTROL_HEIGHT } as const;
/** The chosen view button: primary border and icon. */
const toolActiveSx = { ...toolSx, color: 'primary.main', borderColor: 'primary.main' } as const;

interface ReportToolbarProps<T> {
  title?: string;
  description?: string;
  /** The title is the page's h1 (full-page report) rather than a section heading. */
  isPageTitle: boolean;

  showSearch: boolean;
  searchPlaceholder?: string;
  search: string;
  onSearch: (value: string) => void;

  showFilters: boolean;
  activeFilterCount: number;
  filtersOpen: boolean;
  onToggleFilters: () => void;

  showColumns: boolean;
  columns: ReportColumn<T>[];
  hiddenKeys: string[];
  onToggleColumn: (key: string) => void;

  /** Refresh and Export: no handler, no button. */
  onRefresh?: () => void;
  onExport?: () => void;
  headerActions: HeaderAction[];

  /** Show the list / grid buttons. */
  showViewToggle: boolean;
  view: 'list' | 'grid';
  onViewChange: (view: 'list' | 'grid') => void;
}

export function ReportToolbar<T>(props: ReportToolbarProps<T>) {
  const { columns, hiddenKeys, onToggleColumn, search, onSearch } = props;
  const [searchInput, setSearchInput] = useState(search);

  // A finished term is searched on Enter; an emptied box shows the full list again straight away.
  const changeSearch = (value: string) => {
    setSearchInput(value);
    if (value.trim() === '' && search !== '') onSearch('');
  };
  const [columnMenu, setColumnMenu] = useState<HTMLElement | null>(null);

  const iconActions = props.headerActions.filter((a) => a.variant === 'icon');
  const buttonActions = props.headerActions.filter((a) => a.variant !== 'icon');
  const visibleCount = columns.length - hiddenKeys.length;

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ md: 'center' }}>
        <Box>
          {props.title &&
            (props.isPageTitle ? (
              <Typography variant="h5" component="h1" fontWeight={700} sx={{ ...GLOSSY_TEXT, fontSize: 16 }}>{props.title}</Typography>
            ) : (
              <Typography variant="h6" component="h2" sx={{ ...GLOSSY_TEXT, fontSize: 14 }}>{props.title}</Typography>
            ))}
          {props.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, fontSize: 12.5 }}>
              {props.description}
            </Typography>
          )}
        </Box>

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          {props.showSearch && (
            <TextField
              size="small"
              margin="none"
              value={searchInput}
              onChange={(e) => changeSearch(e.target.value)}
              // Search only when the user presses Enter: one API call per finished search term.
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchInput.trim() !== search) onSearch(searchInput.trim());
              }}
              placeholder={props.searchPlaceholder ?? 'Search...'}
              slotProps={{
                htmlInput: { 'aria-label': 'Search' },
                input: {
                  startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                  endAdornment: searchInput && (
                    <InputAdornment position="end">
                      <IconButton aria-label="Clear search" edge="end" onClick={() => changeSearch('')} sx={{ p: 0.25 }}>
                        <ClearIcon />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              fullWidth={false}
              sx={{ width: { xs: '100%', sm: 220 }, '& .MuiOutlinedInput-root': { bgcolor: 'background.paper', pl: 1.25 } }}
            />
          )}

          {props.showFilters && (
            <TooltipPopup content="Filters">
              <IconButton aria-label="Filters" aria-expanded={props.filtersOpen} onClick={props.onToggleFilters} sx={toolSx}>
                <Badge color="primary" badgeContent={props.activeFilterCount}>
                  <FilterListIcon fontSize="small" />
                </Badge>
              </IconButton>
            </TooltipPopup>
          )}
          {props.showViewToggle && (
            <>
              <TooltipPopup content="List view">
                <IconButton aria-label="List view" aria-pressed={props.view === 'list'} onClick={() => props.onViewChange('list')}
                  sx={props.view === 'list' ? toolActiveSx : toolSx}>
                  <ListViewIcon fontSize="small" />
                </IconButton>
              </TooltipPopup>
              <TooltipPopup content="Grid view">
                <IconButton aria-label="Grid view" aria-pressed={props.view === 'grid'} onClick={() => props.onViewChange('grid')}
                  sx={props.view === 'grid' ? toolActiveSx : toolSx}>
                  <GridViewIcon fontSize="small" />
                </IconButton>
              </TooltipPopup>
            </>
          )}
          {props.onRefresh && (
            <TooltipPopup content="Refresh">
              <IconButton aria-label="Refresh" onClick={props.onRefresh} sx={toolSx}><RefreshIcon fontSize="small" /></IconButton>
            </TooltipPopup>
          )}
          {props.showColumns && (
            <TooltipPopup content="Columns">
              <IconButton aria-label="Columns" onClick={(e) => setColumnMenu(e.currentTarget)} sx={toolSx}><ViewColumnIcon fontSize="small" /></IconButton>
            </TooltipPopup>
          )}
          {props.onExport && (
            <TooltipPopup content="Export CSV">
              <IconButton aria-label="Export CSV" onClick={props.onExport} sx={toolSx}><DownloadIcon fontSize="small" /></IconButton>
            </TooltipPopup>
          )}

          {iconActions.map((action) => (
            <TooltipPopup key={action.key} content={action.label}>
              <IconButton aria-label={action.label} onClick={action.onClick} sx={{ ...toolSx, '& svg': { fontSize: 20 } }}>{action.icon}</IconButton>
            </TooltipPopup>
          ))}

          {buttonActions.map((action) => (
            <Button
              key={action.key}
              kind={action.variant === 'outlined' ? ButtonType.SECONDARY : action.variant === 'text' ? ButtonType.TEXT : ButtonType.PRIMARY}
              startIcon={action.icon}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </Stack>
      </Stack>

      <Menu anchorEl={columnMenu} open={!!columnMenu} onClose={() => setColumnMenu(null)}>
        {columns.map((column) => {
          const visible = !hiddenKeys.includes(column.key);
          return (
            <MenuItem
              key={column.key}
              onClick={() => onToggleColumn(column.key)}
              disabled={visible && visibleCount === 1} // keep at least one column
            >
              <Checkbox checked={visible} size="small" sx={{ p: 0, mr: 1 }} slotProps={{ input: { 'aria-label': column.title } }} />
              <ListItemText primary={column.title} />
            </MenuItem>
          );
        })}
      </Menu>
    </Box>
  );
}
