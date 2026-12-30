import { FormControlLabel, Switch as MuiSwitch, type SwitchProps as MuiSwitchProps } from '@mui/material';

interface SwitchProps extends Omit<MuiSwitchProps, 'color' | 'size' | 'slotProps' | 'onChange'> {
  /** Text beside the switch; clicking it works too. */
  label: string;
  /** Name for screen readers, when `label` alone does not say what is switched (e.g. "Active" in a table row). */
  ariaLabel?: string;
  onChange?: (checked: boolean) => void;
}

/** House on/off switch. Its look (same as the primary Button) is in ThemeProvider. */
export function Switch({ label, ariaLabel, onChange, ...props }: SwitchProps) {
  return (
    <FormControlLabel
      label={label}
      sx={{ m: 0, gap: 1, '& .MuiFormControlLabel-label': { fontSize: 13 } }}
      control={
        <MuiSwitch
          {...props}
          onChange={(_, checked) => onChange?.(checked)}
          slotProps={{ input: { role: 'switch', 'aria-label': ariaLabel } }}
        />
      }
    />
  );
}
