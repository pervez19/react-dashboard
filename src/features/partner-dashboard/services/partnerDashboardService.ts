import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse } from '../../../shared/types/sharedTypes';
import type { DashboardOverview, ProjectStatistics, RecentItems } from '../types/partnerDashboardTypes';

const dashboardUrl = (accountId: string, part: string) => `${API_URLS.PARTNER_DASHBOARD}/account/${accountId}/${part}`;

/** Every figure is counted by the server for the given account, which must be the signed-in user's. */
export const partnerDashboardService = {
  overview: (accountId: string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<DashboardOverview>>(dashboardUrl(accountId, 'overview'), { signal }).then((r) => r.data),

  projectStatistics: (accountId: string, signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<ProjectStatistics>>(dashboardUrl(accountId, 'project-statistics'), { signal })
      .then((r) => r.data),

  recent: (accountId: string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<RecentItems>>(dashboardUrl(accountId, 'recent'), { signal }).then((r) => r.data),
};
