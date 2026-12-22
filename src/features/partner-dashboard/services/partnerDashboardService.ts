import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse } from '../../../shared/types/sharedTypes';
import type { DashboardOverview, ProjectStatistics, RecentItems } from '../types/partnerDashboardTypes';

const dashboardUrl = (part: string) => `${API_URLS.PARTNER_DASHBOARD}/${part}`;

/** Every figure is counted by the server for the account in the access token. */
export const partnerDashboardService = {
  overview: (signal?: AbortSignal) =>
    apiService.get<ApiResponse<DashboardOverview>>(dashboardUrl('overview'), { signal }).then((r) => r.data),

  projectStatistics: (signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<ProjectStatistics>>(dashboardUrl('project-statistics'), { signal })
      .then((r) => r.data),

  recent: (signal?: AbortSignal) =>
    apiService.get<ApiResponse<RecentItems>>(dashboardUrl('recent'), { signal }).then((r) => r.data),
};
