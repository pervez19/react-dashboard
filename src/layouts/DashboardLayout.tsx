import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import PartnersIcon from '@mui/icons-material/GroupsOutlined';
import ProjectsIcon from '@mui/icons-material/WorkOutlineOutlined';
import AssignmentsIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import AuditIcon from '@mui/icons-material/HistoryOutlined';
import AdministrationIcon from '@mui/icons-material/SettingsOutlined';
import PartnerProjectsIcon from '@mui/icons-material/AccountTreeOutlined';
import UsersIcon from '@mui/icons-material/ManageAccountsOutlined';
import RolesIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import PermissionsIcon from '@mui/icons-material/VpnKeyOutlined';
import { SideMenu, SIDE_MENU_WIDTH } from '../core/components/SideMenu/SideMenu';
import { ContentSkeleton } from '../core/components/Skeleton/Skeleton';
import { PAGE_PADDING, ROUTES } from '../core/constants/appConstants';
import { PERMISSIONS } from '../core/constants/permissions';
import type { NavGroup, NavItem } from '../shared/types/sharedTypes';

const NAV_ITEMS: readonly (NavItem | NavGroup)[] = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: <DashboardIcon />, permissions: [PERMISSIONS.READ_PARTNER_DASHBOARD] },
  {
    label: 'Partners & Projects',
    icon: <PartnerProjectsIcon />,
    items: [
      { label: 'Partners', to: ROUTES.PARTNERS, icon: <PartnersIcon />, permissions: [PERMISSIONS.READ_PARTNERS] },
      { label: 'Projects', to: ROUTES.PROJECTS, icon: <ProjectsIcon />, permissions: [PERMISSIONS.READ_PROJECTS] },
      { label: 'Assignments', to: ROUTES.ASSIGNMENTS, icon: <AssignmentsIcon />, permissions: [PERMISSIONS.READ_PARTNER_PROJECTS] },
    ],
  },
  {
    label: 'Administration',
    icon: <AdministrationIcon />,
    items: [
      { label: 'Users', to: ROUTES.USERS, icon: <UsersIcon />, permissions: [PERMISSIONS.READ_USERS] },
      { label: 'Roles', to: ROUTES.ROLES, icon: <RolesIcon />, permissions: [PERMISSIONS.READ_ROLES] },
      { label: 'Permissions', to: ROUTES.PERMISSIONS, icon: <PermissionsIcon />, permissions: [PERMISSIONS.READ_PERMISSIONS] },
      { label: 'Audit Logs', to: ROUTES.AUDIT_LOGS, icon: <AuditIcon />, permissions: [PERMISSIONS.READ_AUDIT_LOGS] },
    ],
  },
];

/** Signed-in area: the left side menu and the page. Rendered only behind AuthGuard. */
export default function DashboardLayout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      <SideMenu items={NAV_ITEMS} />
      <Box
        component="main"
        id="main"
        sx={{ flex: 1, minWidth: 0, ml: `${SIDE_MENU_WIDTH}px`, px: PAGE_PADDING.x, py: PAGE_PADDING.y, display: 'flex', flexDirection: 'column' }}
      >
        <Suspense fallback={<ContentSkeleton />}>
          <Outlet />
        </Suspense>
      </Box>
    </Box>
  );
}
