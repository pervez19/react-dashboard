import type { Partner } from '../../partners/types/partnerTypes';
import type { Project } from '../../projects/types/projectTypes';

/** GET /v1/partner-dashboard/overview */
export interface DashboardOverview {
  totalPartners: number;
  activePartners: number;
  inactivePartners: number;
  suspendedPartners: number;
  totalProjects: number;
  plannedProjects: number;
  ongoingProjects: number;
  completedProjects: number;
  onHoldProjects: number;
  cancelledProjects: number;
}

/** GET /v1/partner-dashboard/project-statistics */
export interface ProjectStatistics {
  byStatus: { label: string; count: number }[];
  /** Top 10 partners by number of active projects. */
  byPartner: { partnerId: number; partnerName: string; count: number }[];
}

/** GET /v1/partner-dashboard/recent */
export interface RecentItems {
  recentPartners: Partner[];
  recentProjects: Project[];
}
