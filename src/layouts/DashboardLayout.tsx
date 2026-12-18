import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import PartnersIcon from '@mui/icons-material/GroupsOutlined';
import ProjectsIcon from '@mui/icons-material/WorkOutlineOutlined';
import AssignmentsIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import AuditIcon from '@mui/icons-material/HistoryOutlined';
import { SideMenu, SIDE_MENU_WIDTH } from '../core/components/SideMenu/SideMenu';
import { ContentSkeleton } from '../core/components/Skeleton/Skeleton';
import { PAGE_PADDING, ROUTES } from '../core/constants/appConstants';
import { PERMISSIONS } from '../core/constants/permissions';
import type { NavItem } from '../shared/types/sharedTypes';

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: <DashboardIcon />, permissions: [PERMISSIONS.READ_PARTNER_DASHBOARD] },
  { label: 'Partners', to: ROUTES.PARTNERS, icon: <PartnersIcon />, permissions: [PERMISSIONS.READ_PARTNERS] },
  { label: 'Projects', to: ROUTES.PROJECTS, icon: <ProjectsIcon />, permissions: [PERMISSIONS.READ_PROJECTS] },
  { label: 'Assignments', to: ROUTES.ASSIGNMENTS, icon: <AssignmentsIcon />, permissions: [PERMISSIONS.READ_PARTNER_PROJECTS] },
  { label: 'Audit Logs', to: ROUTES.AUDIT_LOGS, icon: <AuditIcon />, permissions: [PERMISSIONS.READ_AUDIT_LOGS] },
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
