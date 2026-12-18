import { useEffect, useState } from 'react';
import { Autocomplete, CircularProgress, TextField } from '@mui/material';
import type { PickerOption } from '../types/partnerProjectTypes';

const SEARCH_DELAY_MS = 300;

interface EntityPickerProps {
  label: string;
  value: PickerOption | null;
  onChange: (value: PickerOption | null) => void;
  /** Asks the server for matching options. Must be a stable function (defined outside the component). */
  search: (text: string, signal: AbortSignal) => Promise<PickerOption[]>;
  disabled?: boolean;
  error?: string;
}

/** Searchable dropdown: the server does the searching, so it works with any number of records. */
export function EntityPicker({ label, value, onChange, search, disabled = false, error }: EntityPickerProps) {
  const [input, setInput] = useState('');
  const [options, setOptions] = useState<PickerOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (disabled) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      search(input, controller.signal)
        .then((found) => !controller.signal.aborted && setOptions(found))
        .catch(() => !controller.signal.aborted && setOptions([]))
        .finally(() => !controller.signal.aborted && setLoading(false));
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [input, search, disabled]);

  // The selected option must always be in the list, even when the latest search didn't return it.
  const allOptions = value && !options.some((o) => o.id === value.id) ? [value, ...options] : options;

  return (
    <Autocomplete
      options={allOptions}
      value={value}
      onChange={(_event, option) => onChange(option)}
      inputValue={input}
      onInputChange={(_event, text) => setInput(text)}
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, selected) => option.id === selected.id}
      filterOptions={(all) => all} // already filtered by the server
      loading={loading}
      disabled={disabled}
      noOptionsText="No matches"
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required
          error={!!error}
          helperText={error ?? 'Type to search'}
          slotProps={{
            input: {
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading && <CircularProgress color="inherit" size={18} />}
                  {params.InputProps.endAdornment}
                </>
              ),
            },
          }}
        />
      )}
    />
  );
}
