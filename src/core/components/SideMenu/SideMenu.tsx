import { useState, type ReactElement } from 'react';
import { Link as RouterLink, NavLink } from 'react-router-dom';
import { Avatar, Box, ButtonBase, Divider, ListItemIcon, Menu, MenuItem, Stack, Typography } from '@mui/material';
import BrandIcon from '@mui/icons-material/Handshake';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useTheme } from '../../../shared/hooks/useTheme';
import { TooltipPopup } from '../TooltipPopup/TooltipPopup';
import { getInitials } from '../../utils/commonUtils';
import { APP_NAME, ROUTES } from '../../constants/appConstants';
import { SIDE_MENU_COLORS as C } from '../../constants/themeConstants';
import type { NavItem } from '../../../shared/types/sharedTypes';

/** The page content is offset by this much. */
export const SIDE_MENU_WIDTH = 52;

// All colours come from SIDE_MENU_COLORS (themeConstants).

const iconButtonSx = {
  width: 36,
  height: 36,
  borderRadius: '4px',
  color: C.icon,
  '& svg': { fontSize: 20 },
  '&:hover': { bgcolor: C.hover, color: C.iconActive },
  '&.active': { bgcolor: C.active, color: C.iconActive },
} as const;

/** The name shows in a tooltip to the right of the rail (also on keyboard focus). */
function RailTooltip({ name, children }: { name: string; children: ReactElement }) {
  return <TooltipPopup content={name} placement="right" arrow={false}>{children}</TooltipPopup>;
}

/**
 * The app's only navigation: a narrow black rail of icons; hovering (or focusing) an icon shows its name.
 * Brand at the top, the theme switch and profile at the bottom.
 * Items the user has no role or permission for are not rendered (the backend still enforces).
 */
export function SideMenu({ items }: { items: readonly NavItem[] }) {
  const { user, logout, isLoading, hasAnyRole, hasAnyPermission } = useAuth();
  const { resolvedMode, toggle } = useTheme();
  const [profileMenu, setProfileMenu] = useState<HTMLElement | null>(null);
  const visible = items.filter((item) => hasAnyRole(item.roles ?? []) && hasAnyPermission(item.permissions ?? []));
  const dark = resolvedMode === 'dark';

  return (
    <Stack
      component="aside"
      alignItems="center"
      sx={(t) => ({
        position: 'fixed',
        inset: '0 auto 0 0',
        zIndex: t.zIndex.drawer,
        width: SIDE_MENU_WIDTH,
        py: 1.5,
        overflowY: 'auto',
        bgcolor: C.background,
      })}
    >
      <RailTooltip name={APP_NAME}>
        <ButtonBase component={RouterLink} to={ROUTES.DASHBOARD} aria-label={APP_NAME} sx={{ ...iconButtonSx, color: C.iconActive, mb: 1.5, '& svg': { fontSize: 24 } }}>
          <BrandIcon />
        </ButtonBase>
      </RailTooltip>

      <Stack component="nav" aria-label="Dashboard" spacing={0.75} alignItems="center" sx={{ flex: 1 }}>
        {visible.map((item) => (
          <RailTooltip key={item.to} name={item.label}>
            <ButtonBase component={NavLink} to={item.to} aria-label={item.label} sx={iconButtonSx}>
              {item.icon}
            </ButtonBase>
          </RailTooltip>
        ))}
      </Stack>

      <Box sx={{ width: 28, mb: 1.5, borderTop: `1px solid ${C.divider}` }} />

      {/* Vertical sun / moon pill: sun on top, moon below; the knob slides behind the active mode. */}
      <RailTooltip name={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
        <ButtonBase
          role="switch"
          aria-checked={dark}
          aria-label="Dark mode"
          onClick={toggle}
          sx={{
            position: 'relative',
            width: 24,
            height: 46,
            py: '5px',
            mb: 1.5,
            borderRadius: 12,
            flexDirection: 'column',
            justifyContent: 'space-between',
            bgcolor: C.toggleTrack,
            '& svg': { position: 'relative', fontSize: 13, color: C.icon, transition: 'color 150ms' },
            [`& svg:nth-of-type(${dark ? 2 : 1})`]: { color: C.iconActive },
          }}
        >
          <Box
            aria-hidden
            sx={{
              position: 'absolute', left: 2, top: dark ? 24 : 2, width: 20, height: 20,
              borderRadius: '50%', bgcolor: C.toggleKnob, transition: 'top 150ms ease',
            }}
          />
          <LightModeIcon />
          <DarkModeIcon />
        </ButtonBase>
      </RailTooltip>

      {user && (
        <RailTooltip name={user.name}>
          <ButtonBase
            onClick={(e) => setProfileMenu(e.currentTarget)}
            aria-label="Account menu"
            aria-haspopup="menu"
            aria-expanded={!!profileMenu}
            sx={{ borderRadius: '50%' }}
          >
            <Avatar sx={{ width: 30, height: 30, bgcolor: C.active, color: C.iconActive, fontSize: 12, fontWeight: 600 }}>
              {getInitials(user.name)}
            </Avatar>
          </ButtonBase>
        </RailTooltip>
      )}

      <Menu
        anchorEl={profileMenu}
        open={!!profileMenu}
        onClose={() => setProfileMenu(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ px: 2, py: 0.75 }}>
          <Typography variant="body2" fontWeight={600}>{user?.name}</Typography>
          <Typography variant="caption" color="text.secondary">{user?.email}</Typography>
        </Box>
        <Divider />
        <MenuItem
          dense
          disabled={isLoading}
          onClick={() => {
            setProfileMenu(null);
            void logout();
          }}
        >
          <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
    </Stack>
  );
}
