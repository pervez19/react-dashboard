import { useState, type ReactNode } from 'react';
import { Box, InputAdornment, MenuItem, Stack, TextField } from '@mui/material';
import ClearFiltersIcon from '@mui/icons-material/FilterAltOffOutlined';
import TextIcon from '@mui/icons-material/SearchOutlined';
import SelectIcon from '@mui/icons-material/FilterListOutlined';
import BooleanIcon from '@mui/icons-material/ToggleOnOutlined';
import DateIcon from '@mui/icons-material/CalendarTodayOutlined';
import NumberIcon from '@mui/icons-material/NumbersOutlined';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { DateRangeFilter } from './DateRangeFilter';
import { CONTROL_RADIUS } from './reportUtils';
import type { FilterType, FilterValues, ReportFilter } from './reportTypes';

interface ReportFiltersProps {
  filters: ReportFilter[];
  /** The filters currently used by the table. */
  applied: FilterValues;
  onApply: (values: FilterValues) => void;
  /** Side padding, matching the table's first column. */
  gutter: number | { xs: number; md: number };
}

const DEFAULT_ICONS: Record<FilterType, ReactNode> = {
  text: <TextIcon />,
  select: <SelectIcon />,
  multiSelect: <SelectIcon />,
  boolean: <BooleanIcon />,
  date: <DateIcon />,
  dateRange: <DateIcon />,
  numberRange: <NumberIcon />,
};

const FIELD_SX = { width: { xs: '100%', sm: 'auto' }, minWidth: 150, '& .MuiOutlinedInput-root': { borderRadius: CONTROL_RADIUS } };
const PLACEHOLDER_SX = { color: 'text.secondary' };

const isDate = (filter: ReportFilter) => filter.type === 'date' || filter.type === 'dateRange';
const isSet = (value: string | string[] | undefined) => (Array.isArray(value) ? value.length > 0 : !!value);

/**
 * Filter pills built from the config. Selects and dates apply as soon as they change;
 * typed values (text, numbers) apply on Enter or when the field loses focus.
 */
export function ReportFilters({ filters, applied, onApply, gutter }: ReportFiltersProps) {
  const [draft, setDraft] = useState<FilterValues>(applied);

  const text = (name: string) => {
    const value = draft[name];
    return typeof value === 'string' ? value : '';
  };
  const list = (name: string) => {
    const value = draft[name];
    return Array.isArray(value) ? value : [];
  };
  /** Change one value; apply it now unless the user is still typing. */
  const set = (name: string, value: string | string[], applyNow = true) => {
    const next = { ...draft, [name]: value };
    setDraft(next);
    if (applyNow) onApply(next);
  };
  const setMany = (values: FilterValues) => {
    const next = { ...draft, ...values };
    setDraft(next);
    onApply(next);
  };
  // Skip when nothing changed, so leaving a field does not reload the table.
  const commitTyped = () => {
    if (JSON.stringify(draft) !== JSON.stringify(applied)) onApply(draft);
  };
  const clear = () => {
    setDraft({});
    onApply({});
  };

  const typedProps = {
    onBlur: commitTyped,
    onKeyDown: (e: { key: string }) => e.key === 'Enter' && commitTyped(),
  };

  const renderFilter = (filter: ReportFilter) => {
    const { key, label, type, options = [] } = filter;
    const icon = filter.icon ?? DEFAULT_ICONS[type];
    const adornment = { startAdornment: <InputAdornment position="start">{icon}</InputAdornment> };
    const common = { size: 'small' as const, margin: 'none' as const, fullWidth: false, sx: FIELD_SX };
    const optionLabel = (v: string) => options.find((o) => o.value === v)?.label ?? v;

    switch (type) {
      case 'select':
      case 'boolean': {
        const items = type === 'boolean' ? [{ label: 'Yes', value: 'true' }, { label: 'No', value: 'false' }] : options;
        return (
          <TextField
            key={key} select value={text(key)} onChange={(e) => set(key, e.target.value)} {...common}
            slotProps={{
              input: adornment,
              select: {
                displayEmpty: true,
                SelectDisplayProps: { 'aria-label': label },
                renderValue: (v) =>
                  v ? `${label}: ${items.find((o) => o.value === v)?.label ?? v}` : <Box component="span" sx={PLACEHOLDER_SX}>{label}</Box>,
              },
            }}
          >
            <MenuItem value="">All</MenuItem>
            {items.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
        );
      }
      case 'multiSelect':
        return (
          <TextField
            key={key} select value={list(key)} {...common}
            onChange={(e) => {
              const value: unknown = e.target.value;
              set(key, Array.isArray(value) ? (value as string[]) : String(value).split(','));
            }}
            slotProps={{
              input: adornment,
              select: {
                multiple: true,
                displayEmpty: true,
                SelectDisplayProps: { 'aria-label': label },
                renderValue: (selected) => {
                  const values = selected as string[];
                  return values.length
                    ? `${label}: ${values.map(optionLabel).join(', ')}`
                    : <Box component="span" sx={PLACEHOLDER_SX}>{label}</Box>;
                },
              },
            }}
          >
            {options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
        );
      case 'date':
        return (
          <TextField key={key} type="date" value={text(key)} onChange={(e) => set(key, e.target.value)} {...common}
            slotProps={{ input: adornment, htmlInput: { 'aria-label': label } }} />
        );
      case 'dateRange':
        return (
          <DateRangeFilter
            key={key} label={label} icon={filter.icon}
            from={text(`${key}From`)} to={text(`${key}To`)}
            onChange={(from, to) => setMany({ [`${key}From`]: from, [`${key}To`]: to })}
          />
        );
      case 'numberRange':
        return (
          <Stack key={key} direction="row" spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
            <TextField type="number" placeholder={`${label} min`} value={text(`${key}Min`)} {...common} {...typedProps}
              slotProps={{ input: adornment, htmlInput: { 'aria-label': `${label} min` } }}
              onChange={(e) => set(`${key}Min`, e.target.value, false)} />
            <TextField type="number" placeholder={`${label} max`} value={text(`${key}Max`)} {...common} {...typedProps}
              slotProps={{ input: adornment, htmlInput: { 'aria-label': `${label} max` } }}
              onChange={(e) => set(`${key}Max`, e.target.value, false)} />
          </Stack>
        );
      default:
        return (
          <TextField key={key} placeholder={label} value={text(key)} {...common} {...typedProps}
            slotProps={{ input: adornment, htmlInput: { 'aria-label': label } }}
            onChange={(e) => set(key, e.target.value, false)} />
        );
    }
  };

  return (
    <Box role="group" aria-label="Filters" sx={{ py: 1, px: gutter, borderBottom: 1, borderColor: 'divider' }}>
      <Stack direction="row" useFlexGap flexWrap="wrap" sx={{ gap: 1 }} alignItems="center">
        {/* Date filters first; the rest keep their config order (sort is stable). */}
        {[...filters].sort((a, b) => Number(isDate(b)) - Number(isDate(a))).map(renderFilter)}
        {Object.values(applied).some(isSet) && (
          <Button kind={ButtonType.TEXT} startIcon={<ClearFiltersIcon />} onClick={clear} sx={{ borderRadius: CONTROL_RADIUS }}>Clear filters</Button>
        )}
      </Stack>
    </Box>
  );
}
