import { useState, type MouseEvent, type ReactNode } from 'react';
import { Box, ButtonBase, IconButton, List, ListItemButton, Popover, Stack, Typography } from '@mui/material';
import CalendarIcon from '@mui/icons-material/CalendarTodayOutlined';
import ArrowIcon from '@mui/icons-material/ArrowRightAlt';
import { CONTROL_HEIGHT, CONTROL_RADIUS } from '../../../core/constants/themeConstants';
import PrevIcon from '@mui/icons-material/KeyboardArrowLeft';
import NextIcon from '@mui/icons-material/KeyboardArrowRight';
import PrevYearIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import NextYearIcon from '@mui/icons-material/KeyboardDoubleArrowRight';

interface DateRangeFilterProps {
  label: string;
  icon?: ReactNode;
  /** 'YYYY-MM-DD' or '' */
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Local date as 'YYYY-MM-DD' (en-CA uses that format). */
const toIso = (date: Date) => date.toLocaleDateString('en-CA');
const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toIso(date);
};
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const pretty = (iso: string) => parse(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const PRESETS = [
  { label: 'Today', days: 0 },
  { label: 'Last 1 Day', days: 1 },
  { label: 'Last 7 Days', days: 7 },
  { label: 'Last 30 Days', days: 30 },
];

/** One pill showing "from → to"; opens presets and a two-month calendar. Click a start day, then an end day. */
export function DateRangeFilter({ label, icon, from, to, onChange }: DateRangeFilterProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  // First month shown; the second is the month after it.
  const [month, setMonth] = useState(() => {
    const start = from ? parse(from) : new Date();
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });
  // A start day picked while the end day is not yet chosen.
  const [pickedStart, setPickedStart] = useState('');

  const open = (event: MouseEvent<HTMLElement>) => {
    setPickedStart('');
    setAnchor(event.currentTarget);
  };
  const close = () => setAnchor(null);
  const choose = (newFrom: string, newTo: string) => {
    onChange(newFrom, newTo);
    close();
  };
  const shift = (months: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + months, 1));

  const pickDay = (iso: string) => {
    if (!pickedStart) return setPickedStart(iso);
    // ISO strings compare correctly as text.
    choose(pickedStart < iso ? pickedStart : iso, pickedStart < iso ? iso : pickedStart);
  };

  const rangeFrom = pickedStart || from;
  const rangeTo = pickedStart ? '' : to;
  const today = toIso(new Date());

  const renderMonth = (first: Date, side: 'left' | 'right') => {
    // 6 weeks starting on the Sunday on or before the 1st.
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
    const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
    return (
      <Box sx={{ width: 252 }}>
        <Stack direction="row" alignItems="center" sx={{ mb: 1, height: 32 }}>
          {side === 'left' && (
            <>
              <IconButton aria-label="Previous year" onClick={() => shift(-12)}><PrevYearIcon fontSize="small" /></IconButton>
              <IconButton aria-label="Previous month" onClick={() => shift(-1)}><PrevIcon fontSize="small" /></IconButton>
            </>
          )}
          <Typography sx={{ flex: 1, textAlign: 'center', fontWeight: 600 }}>
            {first.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
          </Typography>
          {side === 'right' && (
            <>
              <IconButton aria-label="Next month" onClick={() => shift(1)}><NextIcon fontSize="small" /></IconButton>
              <IconButton aria-label="Next year" onClick={() => shift(12)}><NextYearIcon fontSize="small" /></IconButton>
            </>
          )}
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 36px)', rowGap: 0.25 }}>
          {WEEK_DAYS.map((d) => (
            <Typography key={d} variant="caption" sx={{ textAlign: 'center', fontWeight: 600, lineHeight: '32px' }}>{d}</Typography>
          ))}
          {days.map((day) => {
            const iso = toIso(day);
            const outside = day.getMonth() !== first.getMonth();
            const edge = iso === rangeFrom || iso === rangeTo;
            const between = !!rangeFrom && !!rangeTo && iso > rangeFrom && iso < rangeTo;
            return (
              <ButtonBase
                key={iso}
                onClick={() => pickDay(iso)}
                aria-label={day.toDateString()}
                aria-pressed={edge}
                sx={{
                  height: 32,
                  fontSize: 13,
                  borderRadius: CONTROL_RADIUS,
                  color: edge ? 'primary.contrastText' : outside ? 'text.disabled' : iso === today ? 'primary.main' : 'text.primary',
                  fontWeight: iso === today ? 700 : 400,
                  bgcolor: edge ? 'primary.main' : between ? 'action.selected' : 'transparent',
                  '&:hover': { bgcolor: edge ? 'primary.dark' : 'action.hover' },
                }}
              >
                {day.getDate()}
              </ButtonBase>
            );
          })}
        </Box>
      </Box>
    );
  };

  return (
    <>
      <ButtonBase
        onClick={open}
        aria-label={`${label}: ${from ? pretty(from) : 'All time'} to ${to ? pretty(to) : 'Today'}`}
        sx={{
          height: CONTROL_HEIGHT,
          px: 1.25,
          gap: 1,
          border: 1,
          // Same border colour as MUI's outlined inputs.
          borderColor: anchor ? 'primary.main' : 'rgba(var(--mui-palette-common-onBackgroundChannel) / 0.23)',
          borderRadius: CONTROL_RADIUS,
          fontSize: 13,
          color: 'text.secondary',
          width: { xs: '100%', sm: 'auto' },
          justifyContent: 'flex-start',
          '&:hover': { borderColor: 'text.primary' },
          '& svg': { fontSize: 18 },
        }}
      >
        {icon ?? <CalendarIcon />}
        <Box component="span" sx={{ minWidth: 90, textAlign: 'left', color: from ? 'text.primary' : undefined }}>
          {from ? pretty(from) : 'All time'}
        </Box>
        <ArrowIcon />
        <Box component="span" sx={{ minWidth: 90, textAlign: 'left', color: to ? 'text.primary' : undefined }}>
          {to ? pretty(to) : 'Today'}
        </Box>
      </ButtonBase>

      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 0.5 } } }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }}>
          <List dense sx={{ minWidth: 140, borderRight: { md: 1 }, borderColor: { md: 'divider' } }}>
            {PRESETS.map((p) => (
              <ListItemButton key={p.label} onClick={() => choose(daysAgo(p.days), today)}>{p.label}</ListItemButton>
            ))}
            <ListItemButton onClick={() => choose('', '')}>All time</ListItemButton>
          </List>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ p: 2 }}>
            {renderMonth(month, 'left')}
            {renderMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1), 'right')}
          </Stack>
        </Stack>
      </Popover>
    </>
  );
}
