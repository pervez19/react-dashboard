import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { Permission } from '../types/roleTypes';

/** Read only: each permission belongs to a check in the backend's code, so creating one here would protect nothing. */
export const permissionService = {
  list: (params: Record<string, string | number>, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Page<Permission>>>(API_URLS.PERMISSIONS, { params, signal }).then((r) => r.data),

  listAll: (signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<Permission[]>>(API_URLS.PERMISSIONS, { params: { isPagedResult: false, sortBy: 'name', sortDirection: 'ASC' }, signal })
      .then((r) => r.data),
};
