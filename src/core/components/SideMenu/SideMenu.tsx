import { useState, type ReactElement } from 'react';
import { Link as RouterLink, NavLink } from 'react-router-dom';
import { Avatar, Box, ButtonBase, Divider, ListItemIcon, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material';
import BrandIcon from '@mui/icons-material/Handshake';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useTheme } from '../../../shared/hooks/useTheme';
import { getInitials } from '../../utils/commonUtils';
import { APP_NAME, ROUTES } from '../../constants/appConstants';
import type { NavItem } from '../../../shared/types/sharedTypes';

/** The page content is offset by this much. */
export const SIDE_MENU_WIDTH = 56;

// The rail is near-black in both light and dark mode, so its colours are fixed rather than taken from the theme.
// Soft contrast on purpose: pure white on pure black is tiring to look at.
const RAIL = '#141414';
const TEXT = '#c8c8c8';
const HOVER = 'rgba(255, 255, 255, 0.08)';
const ACTIVE = '#3a3a3a';

const iconButtonSx = {
  width: 38,
  height: 38,
  borderRadius: '4px',
  color: TEXT,
  '& svg': { fontSize: 20 },
  '&:hover': { bgcolor: HOVER, color: '#fff' },
  '&.active': { bgcolor: ACTIVE, color: '#fff' },
} as const;

const TOOLTIP_BG = '#222222';

/** The name shows in a tooltip to the right of the rail (also on keyboard focus). */
function RailTooltip({ name, children }: { name: string; children: ReactElement }) {
  return (
    <Tooltip
      title={name}
      placement="right"
      enterTouchDelay={300}
      slotProps={{
        popper: { modifiers: [{ name: 'offset', options: { offset: [0, 8] } }] },
        tooltip: {
          sx: {
            bgcolor: TOOLTIP_BG,
            color: '#fff',
            fontSize: 12.5,
            fontWeight: 500,
            px: 1.25,
            py: 0.75,
            borderRadius: 0.5,
            boxShadow: '0 4px 14px rgba(16, 26, 54, 0.25)',
          },
        },
      }}
    >
      {children}
    </Tooltip>
  );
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
        bgcolor: RAIL,
      })}
    >
      <RailTooltip name={APP_NAME}>
        <ButtonBase component={RouterLink} to={ROUTES.DASHBOARD} aria-label={APP_NAME} sx={{ ...iconButtonSx, color: '#fff', mb: 1.5, '& svg': { fontSize: 24 } }}>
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

      <Box sx={{ width: 28, mb: 1.5, borderTop: '1px solid rgba(255, 255, 255, 0.12)' }} />

      {/* Vertical sun / moon pill: sun on top, moon below; the blue knob slides behind the active mode. */}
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
            bgcolor: 'rgba(255, 255, 255, 0.12)',
            '& svg': { position: 'relative', fontSize: 13, color: TEXT, transition: 'color 150ms' },
            [`& svg:nth-of-type(${dark ? 2 : 1})`]: { color: '#fff' },
          }}
        >
          <Box
            aria-hidden
            sx={{
              position: 'absolute', left: 2, top: dark ? 24 : 2, width: 20, height: 20,
              borderRadius: '50%', bgcolor: '#5a5a5a', transition: 'top 150ms ease',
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
            <Avatar sx={{ width: 30, height: 30, bgcolor: ACTIVE, color: '#fff', fontSize: 12, fontWeight: 600 }}>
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
