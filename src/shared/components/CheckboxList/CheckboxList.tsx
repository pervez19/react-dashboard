import { useState } from 'react';
import { Box, Checkbox, FormControl, FormControlLabel, FormGroup, FormLabel, TextField, Typography } from '@mui/material';

export interface CheckboxItem {
  id: number;
  label: string;
  description?: string | null;
  /** Cannot be changed; say why in `description`. */
  disabled?: boolean;
}

interface CheckboxListProps {
  label: string;
  items: CheckboxItem[];
  selected: number[];
  onChange: (selected: number[]) => void;
}

/** Longer lists get a search box. */
const SEARCH_FROM = 10;

/** Pick any number of items; each one can have a line of explanation. */
export function CheckboxList({ label, items, selected, onChange }: CheckboxListProps) {
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const shown = items.filter((item) => `${item.label} ${item.description ?? ''}`.toLowerCase().includes(text));

  const toggle = (id: number) =>
    onChange(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);

  return (
    <FormControl component="fieldset" fullWidth>
      <FormLabel component="legend" sx={{ mb: 0.5, fontSize: 13, fontWeight: 600 }}>{label}</FormLabel>
      {items.length > SEARCH_FROM && (
        <TextField
          type="search"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          // Enter must not submit the form around the list.
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          slotProps={{ htmlInput: { 'aria-label': `Search ${label.toLowerCase()}` } }}
        />
      )}
      <FormGroup sx={{ maxHeight: 360, overflowY: 'auto', flexWrap: 'nowrap' }}>
        {shown.map((item) => (
          <FormControlLabel
            key={item.id}
            disabled={item.disabled}
            sx={{ alignItems: 'flex-start', mx: 0, py: 0.25 }}
            control={<Checkbox size="small" checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />}
            label={
              <Box sx={{ pt: 0.875 }}>
                <Typography variant="body2" fontWeight={500}>{item.label}</Typography>
                {item.description && (
                  <Typography variant="caption" color="text.secondary" component="p">{item.description}</Typography>
                )}
              </Box>
            }
          />
        ))}
        {shown.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>Nothing matches your search.</Typography>
        )}
      </FormGroup>
    </FormControl>
  );
}
