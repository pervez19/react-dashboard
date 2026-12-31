import { useEffect, useState, type ReactElement } from 'react';
import { Link as RouterLink, NavLink, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { keyframes } from '@mui/material/styles';
import { Avatar, Backdrop, Box, ButtonBase, Divider, ListItemIcon, Menu, MenuItem, Stack, Typography, useMediaQuery } from '@mui/material';
import BrandIcon from '@mui/icons-material/Handshake';
import OpenIcon from '@mui/icons-material/ChevronRight';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useTheme } from '../../../shared/hooks/useTheme';
import { Skeleton } from '../Skeleton/Skeleton';
import { TooltipPopup } from '../TooltipPopup/TooltipPopup';
import { getInitials } from '../../utils/commonUtils';
import { APP_NAME, ROUTES } from '../../constants/appConstants';
import { CONTROL_RADIUS, SIDE_MENU_COLORS as C } from '../../constants/themeConstants';
import type { NavGroup, NavItem } from '../../../shared/types/sharedTypes';

/** The page content is offset by this much. */
export const SIDE_MENU_WIDTH = 52;
const SUB_MENU_WIDTH = 220;
const slideIn = keyframes({ from: { transform: 'translateX(-100%)' } });
/** The open / close tab. As wide as the page's side padding on phones, so it covers neither the rail nor the page title. */
const BUTTON_WIDTH = 12;
/** Its `left`: just outside the rail, or just inside the panel's right border. */
const BUTTON_CLOSED_LEFT = SIDE_MENU_WIDTH;
const BUTTON_OPEN_LEFT = SIDE_MENU_WIDTH + SUB_MENU_WIDTH - BUTTON_WIDTH - 1;
const buttonSlideIn = keyframes({ from: { left: BUTTON_CLOSED_LEFT } });
const fadeIn = keyframes({ from: { opacity: 0 } });
const fadeOut = keyframes({ from: { opacity: 1, visibility: 'visible' }, to: { opacity: 0, visibility: 'hidden' } });
/** Shared by everything that moves when the submenu opens or closes, so it moves as one piece. */
const SLIDE_TIMING = '250ms cubic-bezier(0.4, 0, 0.2, 1)';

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

/** True when the open page, or a sub-page of it, is in this submenu. */
const hasPage = (group: NavGroup, pathname: string) =>
  group.items.some((item) => matchPath({ path: item.to, end: false }, pathname));

interface SubMenuButtonProps {
  group: NavGroup;
  open: boolean;
  /** One of its pages is open. */
  active: boolean;
  onClick: () => void;
}

/** An icon that opens a submenu. */
function SubMenuButton({ group, open, active, onClick }: SubMenuButtonProps) {
  return (
    <RailTooltip name={group.label}>
      <ButtonBase
        onClick={onClick}
        aria-label={group.label}
        aria-expanded={open}
        aria-controls="sub-menu"
        className={active ? 'active' : undefined}
        sx={iconButtonSx}
      >
        {group.icon}
      </ButtonBase>
    </RailTooltip>
  );
}

/** Moves at the same speed everywhere; no movement for people who turned animations off. */
const slide = (property: string) => ({
  transition: `${property} ${SLIDE_TIMING}`,
  '@media (prefers-reduced-motion: reduce)': { transition: 'none', animation: 'none' },
});

interface SubMenuPanelProps {
  group: NavGroup;
  open: boolean;
  /** False on pages outside this submenu (Dashboard, Welcome): there is nothing to open or close there. */
  showButton: boolean;
  onToggle: () => void;
}

/**
 * The pages of a submenu, in a panel that slides out from behind the rail, left to right, and moves the page content
 * to the right. The button in its header closes it; from the rail's edge it opens it again. Switching to another submenu
 * moves nothing: only the list fades to the new one. On phones and tablets (below `md`) there is no room beside the
 * panel, so there it covers the dimmed content and closes after choosing a page or tapping outside it.
 */
function SubMenuPanel({ group, open, showButton, onToggle }: SubMenuPanelProps) {
  const coversPage = useMediaQuery('(max-width:899.95px)'); // below the theme's `md`

  return (
    <>
      <Backdrop open={coversPage && open} onClick={onToggle} sx={{ zIndex: (t) => t.zIndex.drawer - 2 }} />
      <Box
        id="sub-menu"
        component="nav"
        aria-label={group.label}
        sx={{
          position: 'fixed',
          inset: `0 auto 0 ${SIDE_MENU_WIDTH}px`,
          zIndex: (t) => t.zIndex.drawer - 1, // below the rail, so it comes from behind it
          width: SUB_MENU_WIDTH,
          maxWidth: `calc(100vw - ${SIDE_MENU_WIDTH}px)`,
          px: 1,
          overflowY: 'auto',
          bgcolor: 'background.default',
          borderRight: 1,
          borderColor: 'divider',
          transform: open ? 'none' : 'translateX(-100%)',
          visibility: open ? 'visible' : 'hidden', // closed: its links cannot be reached with Tab
          animation: open ? `${slideIn} ${SLIDE_TIMING}` : 'none',
          ...slide('transform'),
          transitionProperty: 'transform, visibility',
        }}
      >
        {/* The key restarts the fade for each submenu. */}
        <Box key={group.label} sx={{ animation: `${fadeIn} ${SLIDE_TIMING}`, '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}>
          <Typography variant="subtitle2" component="h2" noWrap sx={{ mx: -1, mb: 1, pl: 2, pr: 3, lineHeight: '52px', borderBottom: 1, borderColor: 'divider' }}>
            {group.label}
          </Typography>
          <Stack spacing={0.5} useFlexGap sx={{ position: 'relative' }}>
            {group.items.map((item) => (
              <ButtonBase
                key={item.to}
                component={NavLink}
                to={item.to}
                onClick={coversPage ? onToggle : undefined}
                sx={{
                  height: 36, px: 1, gap: 1.5, justifyContent: 'flex-start', borderRadius: '4px', fontSize: 14, color: 'text.secondary',
                  '& svg': { fontSize: 20 },
                  '&:hover': { bgcolor: 'action.hover' },
                  '&.active': { bgcolor: 'action.selected', color: 'primary.main', fontWeight: 600 },
                }}
              >
                {item.icon}
                {item.label}
              </ButtonBase>
            ))}
            {/* Shimmering bars over the items for a moment when the submenu opens or changes. The items below work at once. */}
            <Stack
              aria-hidden
              spacing={0.5}
              sx={{
                position: 'absolute', inset: 0, pointerEvents: 'none', bgcolor: 'background.default', opacity: 0, visibility: 'hidden',
                animation: open ? `${fadeOut} 250ms ease-out 450ms backwards` : 'none',
                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              }}
            >
              {group.items.map((item) => (
                <Stack key={item.to} direction="row" alignItems="center" spacing={1.5} sx={{ height: 36, px: 1 }}>
                  <Skeleton variant="circular" width={20} height={20} />
                  <Skeleton variant="rounded" height={12} width={120} />
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Box>
      </Box>
      {/* One button for both states, so it keeps the keyboard focus: in the panel's header, or on the rail's edge when closed. */}
      <RailTooltip name={open ? 'Close submenu' : 'Open submenu'}>
        <ButtonBase
          onClick={onToggle}
          aria-label={open ? 'Close submenu' : 'Open submenu'}
          aria-expanded={open}
          aria-controls="sub-menu"
          sx={{
            position: 'fixed',
            top: 10,
            left: open ? BUTTON_OPEN_LEFT : BUTTON_CLOSED_LEFT,
            zIndex: 'drawer',
            width: BUTTON_WIDTH,
            height: 32,
            // Same surface and lines as the panel; flat on the side that touches the rail or the panel's edge.
            bgcolor: 'background.default',
            color: 'text.secondary',
            border: 1,
            borderColor: 'divider',
            ...(open
              ? { borderRightWidth: 0, borderRadius: `${CONTROL_RADIUS} 0 0 ${CONTROL_RADIUS}` }
              : { borderLeftWidth: 0, borderRadius: `0 ${CONTROL_RADIUS} ${CONTROL_RADIUS} 0` }),
            '&:hover': { color: 'primary.main', borderColor: 'primary.main' },
            '&::before': { content: '""', position: 'absolute', inset: '0 -6px' }, // easier to hit: 24px wide
            '& svg': { fontSize: 16, transform: open ? 'rotate(180deg)' : 'none' },
            // Moves together with the panel, in both directions.
            animation: open ? `${buttonSlideIn} ${SLIDE_TIMING}` : 'none',
            opacity: showButton ? 1 : 0,
            visibility: showButton ? 'visible' : 'hidden',
            ...slide('left'),
            transitionProperty: 'left, opacity, visibility',
          }}
        >
          <OpenIcon />
        </ButtonBase>
      </RailTooltip>
    </>
  );
}

/**
 * The app's only navigation: a narrow black rail of icons; hovering (or focusing) an icon shows its name.
 * An entry with `items` opens a submenu and its first (or `defaultTo`) page. Brand at the top, the theme switch and profile at the bottom.
 * Items the user has no role or permission for are not rendered (the backend still enforces).
 */
export function SideMenu({ items }: { items: readonly (NavItem | NavGroup)[] }) {
  const { user, logout, isLoading, hasAnyRole, hasAnyPermission } = useAuth();
  const { resolvedMode, toggle } = useTheme();
  const [profileMenu, setProfileMenu] = useState<HTMLElement | null>(null);
  const canSee = (item: NavItem) => hasAnyRole(item.roles ?? []) && hasAnyPermission(item.permissions ?? []);
  const visible = items
    .map((entry) => ('items' in entry ? { ...entry, items: entry.items.filter(canSee) } : entry))
    .filter((entry) => ('items' in entry ? entry.items.length > 0 : canSee(entry)));
  const groups = visible.filter((entry) => 'items' in entry);
  const { pathname, key: locationKey } = useLocation();
  const navigate = useNavigate();
  const pageGroup = groups.find((group) => hasPage(group, pathname));
  const pageLabel = pageGroup?.label;
  const [subMenuOpen, setSubMenuOpen] = useState(false);
  /** The submenu last shown; null until a menu icon is clicked: before that there is no panel and no button to open it. */
  const [shownLabel, setShownLabel] = useState<string | null>(null);
  /** A menu icon was clicked and its page is still loading: the submenu must not wait for it, or it would close and open again. */
  const [pageLoading, setPageLoading] = useState(false);
  const shownGroup = groups.find((group) => group.label === shownLabel);
  const activeGroup = pageLoading ? shownGroup : pageGroup;
  // On a page without a submenu (Dashboard, Welcome) the last one is kept while it slides away.
  const subMenu = shownGroup && (activeGroup ?? shownGroup);
  const open = subMenuOpen && !!activeGroup;

  useEffect(() => {
    setPageLoading(false);
    if (pageLabel) setShownLabel((label) => label && pageLabel); // reached in another way, e.g. the Back button
  }, [locationKey, pageLabel]);

  const toggleGroup = (group: NavGroup) => {
    const opening = !(open && group.label === subMenu?.label);
    setShownLabel(group.label);
    setSubMenuOpen(opening);
    // Already on one of its pages: stay there.
    if (opening && !hasPage(group, pathname)) {
      setPageLoading(true);
      navigate((group.items.find((item) => item.to === group.defaultTo) ?? group.items[0]).to);
    }
  };
  const dark = resolvedMode === 'dark';

  return (
    <>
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
          <ButtonBase component={RouterLink} to={ROUTES.WELCOME} aria-label={APP_NAME} sx={{ ...iconButtonSx, color: C.iconActive, mb: 1.5, '& svg': { fontSize: 24 } }}>
            <BrandIcon />
          </ButtonBase>
        </RailTooltip>

        <Stack component="nav" aria-label="Dashboard" spacing={0.75} alignItems="center" sx={{ flex: 1 }}>
          {visible.map((entry) =>
            'items' in entry ? (
              <SubMenuButton
                key={entry.label}
                group={entry}
                open={open && entry.label === subMenu?.label}
                active={entry.label === activeGroup?.label}
                onClick={() => toggleGroup(entry)}
              />
            ) : (
              <RailTooltip key={entry.to} name={entry.label}>
                <ButtonBase component={NavLink} to={entry.to} aria-label={entry.label} sx={iconButtonSx}>
                  {entry.icon}
                </ButtonBase>
              </RailTooltip>
            ),
          )}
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
      {/* Takes up the panel's width in the page, which moves the content. */}
      <Box sx={{ flexShrink: 0, width: { xs: 0, md: open ? SUB_MENU_WIDTH : 0 }, ...slide('width') }} />
      {subMenu && <SubMenuPanel group={subMenu} open={open} showButton={!!activeGroup} onToggle={() => setSubMenuOpen(!open)} />}
    </>
  );
}
