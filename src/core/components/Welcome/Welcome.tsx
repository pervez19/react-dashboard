import { Box, Stack, Typography } from '@mui/material';
import BrandIcon from '@mui/icons-material/Handshake';
import { useAuth } from '../../../shared/hooks/useAuth';
import { APP_NAME } from '../../constants/appConstants';
import { BUTTON_GRADIENT, BUTTON_SHADOW, GLOSSY_TEXT } from '../../constants/themeConstants';

/** Opened by the app icon in the side menu. Needs no permission, so every signed-in user can see it. */
export default function Welcome() {
  const { user } = useAuth();
  return (
    <Stack alignItems="center" justifyContent="center" spacing={2} sx={{ py: 10, px: 2, textAlign: 'center', flex: 1 }}>
      <Box
        aria-hidden
        sx={{
          width: 88, height: 88, borderRadius: '24px', display: 'grid', placeItems: 'center',
          color: '#fff', bgcolor: 'primary.main', backgroundImage: BUTTON_GRADIENT, boxShadow: BUTTON_SHADOW, '& svg': { fontSize: 48 },
        }}
      >
        <BrandIcon />
      </Box>
      <Typography variant="h4" component="h1" fontWeight={700} sx={GLOSSY_TEXT}>Welcome, {user?.name}</Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 480 }}>
        This is {APP_NAME}. Choose a page from the menu on the left to get started.
      </Typography>
    </Stack>
  );
}
