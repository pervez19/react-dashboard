import { Link as RouterLink } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';

interface BackButtonProps {
  /** Path to go back to. */
  to: string;
  label?: string;
}

/** Plain text and arrow: no box, underline or colour change on hover or click. Hover nudges the arrow left. */
const backSx = {
  alignSelf: 'flex-start',
  ml: -1,
  '&:hover, &:active': { bgcolor: 'transparent', backgroundImage: 'none', boxShadow: 'none' },
  '& .MuiButton-startIcon': { transition: 'transform 150ms' },
  '&:hover .MuiButton-startIcon': { transform: 'translateX(-3px)' },
  // No ripple, so keyboard focus gets a visible outline instead.
  '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main' },
} as const;

/** The app's one back button (details and form pages). */
export function BackButton({ to, label = 'Back' }: BackButtonProps) {
  return (
    <Button kind={ButtonType.TEXT} component={RouterLink} to={to} startIcon={<ArrowBackIcon />} disableRipple sx={backSx}>
      {label}
    </Button>
  );
}
