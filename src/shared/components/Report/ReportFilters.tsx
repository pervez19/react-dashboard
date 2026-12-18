import { useState, type FormEvent } from 'react';
import { Box, MenuItem, Stack, TextField } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import type { FilterValues, ReportFilter } from './reportTypes';

interface ReportFiltersProps {
  filters: ReportFilter[];
  /** The filters currently used by the table. */
  applied: FilterValues;
  onApply: (values: FilterValues) => void;
  /** Side padding, matching the table's first column. */
  gutter: number | { xs: number; md: number };
}

const FIELD_WIDTH = { xs: '100%', sm: 160 };
const FIELD_SX = { width: FIELD_WIDTH, '& .MuiOutlinedInput-root': { height: 32, fontSize: 13 }, '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': { fontSize: 13, top: -3 } };

/** Filter inputs built from the config. Nothing is sent until the user presses Apply (or Enter). */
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
  const set = (name: string, value: string | string[]) => setDraft((current) => ({ ...current, [name]: value }));

  const apply = (event: FormEvent) => {
    event.preventDefault();
    onApply(draft);
  };
  const clear = () => {
    setDraft({});
    onApply({});
  };

  const renderFilter = (filter: ReportFilter) => {
    const { key, label, type, options = [] } = filter;
    const common = { size: 'small' as const, margin: 'none' as const, sx: FIELD_SX };
    const dateLabel = { inputLabel: { shrink: true } };

    switch (type) {
      case 'select':
        return (
          <TextField key={key} select label={label} value={text(key)} onChange={(e) => set(key, e.target.value)} {...common}>
            <MenuItem value="">All</MenuItem>
            {options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
        );
      case 'multiSelect':
        return (
          <TextField
            key={key} select label={label} value={list(key)} {...common}
            onChange={(e) => {
              const value: unknown = e.target.value;
              set(key, Array.isArray(value) ? (value as string[]) : String(value).split(','));
            }}
            slotProps={{
              select: {
                multiple: true,
                renderValue: (selected) =>
                  (selected as string[]).map((v) => options.find((o) => o.value === v)?.label ?? v).join(', '),
              },
            }}
          >
            {options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
        );
      case 'boolean':
        return (
          <TextField key={key} select label={label} value={text(key)} onChange={(e) => set(key, e.target.value)} {...common}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="true">Yes</MenuItem>
            <MenuItem value="false">No</MenuItem>
          </TextField>
        );
      case 'date':
        return (
          <TextField key={key} type="date" label={label} value={text(key)} slotProps={dateLabel}
            onChange={(e) => set(key, e.target.value)} {...common} />
        );
      case 'dateRange':
        return (
          <Stack key={key} direction="row" spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
            <TextField type="date" label={`${label} from`} value={text(`${key}From`)} slotProps={dateLabel}
              onChange={(e) => set(`${key}From`, e.target.value)} {...common} />
            <TextField type="date" label={`${label} to`} value={text(`${key}To`)} slotProps={dateLabel}
              onChange={(e) => set(`${key}To`, e.target.value)} {...common} />
          </Stack>
        );
      case 'numberRange':
        return (
          <Stack key={key} direction="row" spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
            <TextField type="number" label={`${label} min`} value={text(`${key}Min`)}
              onChange={(e) => set(`${key}Min`, e.target.value)} {...common} />
            <TextField type="number" label={`${label} max`} value={text(`${key}Max`)}
              onChange={(e) => set(`${key}Max`, e.target.value)} {...common} />
          </Stack>
        );
      default:
        return (
          <TextField key={key} label={label} value={text(key)} onChange={(e) => set(key, e.target.value)} {...common} />
        );
    }
  };

  return (
    <Box component="form" onSubmit={apply} aria-label="Filters" sx={{ py: 1, px: gutter, borderBottom: 1, borderColor: 'divider' }}>
      <Stack direction="row" spacing={0} useFlexGap flexWrap="wrap" sx={{ gap: 1 }} alignItems="center">
        {filters.map(renderFilter)}
        <Stack direction="row" spacing={1}>
          <Button type="submit" size="small" startIcon={<CheckIcon />} sx={{ height: 32, px: 1.5 }}>Apply</Button>
          <Button kind={ButtonType.TEXT} size="small" onClick={clear} sx={{ height: 32 }}>Clear all</Button>
        </Stack>
      </Stack>
    </Box>
  );
}
