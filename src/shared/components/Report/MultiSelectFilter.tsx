import { useState, type ReactNode } from 'react';
import { Box, ButtonBase, Checkbox, InputAdornment, MenuItem, MenuList, Popover, Stack, TextField, Typography } from '@mui/material';
import ChevronIcon from '@mui/icons-material/KeyboardArrowDown';
import SearchIcon from '@mui/icons-material/SearchOutlined';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { INPUT_GRADIENT, INPUT_SHADOW, PRESS_TRANSLATE, SOFT_PRESSED_SHADOW } from '../../../core/constants/themeConstants';
import { filterButtonSx } from './reportUtils';
import type { FilterOption } from './reportTypes';

interface MultiSelectFilterProps {
  label: string;
  icon: ReactNode;
  options: FilterOption[];
  value: string[];
  onChange: (value: string[]) => void;
}

/** Grey, full-width buttons under the search box (glossy like the inputs when the glossy theme is on). */
const panelButtonSx = {
  flex: 1, bgcolor: 'action.hover', color: 'text.secondary',
  backgroundImage: INPUT_GRADIENT, boxShadow: INPUT_SHADOW,
  '&:hover': { bgcolor: 'action.selected', color: 'text.primary' },
  '&:active': { translate: PRESS_TRANSLATE, boxShadow: SOFT_PRESSED_SHADOW },
};

/** Button showing the picked options; opens a panel with search, Clear / Select all and a checkbox list. */
export function MultiSelectFilter({ label, icon, options, value, onChange }: MultiSelectFilterProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [query, setQuery] = useState('');

  const shown = options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  // "Select all" adds what the search shows, keeping earlier picks.
  const selectAll = () => onChange([...new Set([...value, ...shown.map((o) => o.value)])]);

  const summary = value.length === 0
    ? label
    : value.length === 1
      ? `${label}: ${options.find((o) => o.value === value[0])?.label ?? value[0]}`
      : `${label}: ${value.length} selected`;

  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="listbox"
        aria-expanded={!!anchor}
        sx={filterButtonSx(!!anchor)}
      >
        {icon}
        <Box component="span" sx={{ color: value.length ? 'text.primary' : undefined, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{summary}</Box>
        <ChevronIcon sx={{ ml: 'auto' }} />
      </ButtonBase>

      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => {
          setAnchor(null);
          setQuery('');
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 0.5, width: 260, p: 1.25 } } }}
      >
        <TextField
          autoFocus
          margin="none"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${label.toLowerCase()}`}
          slotProps={{
            htmlInput: { 'aria-label': `Search ${label}` },
            input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> },
          }}
        />
        <Stack direction="row" spacing={1} sx={{ my: 1 }}>
          <Button kind={ButtonType.TEXT} onClick={() => onChange([])} sx={panelButtonSx}>Clear</Button>
          <Button kind={ButtonType.TEXT} onClick={selectAll} sx={panelButtonSx}>Select all</Button>
        </Stack>
        <MenuList role="listbox" aria-label={label} aria-multiselectable sx={{ maxHeight: 260, overflowY: 'auto', p: 0 }}>
          {shown.map((o) => (
            <MenuItem
              key={o.value}
              role="option"
              aria-selected={value.includes(o.value)}
              onClick={() => toggle(o.value)}
              sx={{ borderRadius: 1, py: 0.75, px: 1 }}
            >
              <Checkbox size="small" checked={value.includes(o.value)} tabIndex={-1} sx={{ p: 0, mr: 1.25 }} />
              {o.label}
            </MenuItem>
          ))}
          {shown.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ px: 1, py: 1.5 }}>No matches</Typography>
          )}
        </MenuList>
      </Popover>
    </>
  );
}
