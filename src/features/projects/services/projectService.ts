import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { Project, ProjectRequest } from '../types/projectTypes';

type ListParams = Record<string, string | number>;

// Create/update errors are shown inside the form, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

// Multi-tenant, like authentication-services: accountId in the URL (reads, delete) or in the body (create, update).
export const projectService = {
  list: (accountId: string, params: ListParams, signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<Page<Project>>>(`${API_URLS.PROJECTS}/account/${accountId}`, { params, signal })
      .then((r) => r.data),

  get: (accountId: string, id: number | string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Project>>(`${API_URLS.PROJECTS}/account/${accountId}/${id}`, { signal }).then((r) => r.data),

  create: (accountId: string, body: ProjectRequest) =>
    apiService.post<ApiResponse<Project>>(API_URLS.PROJECTS, { ...body, accountId }, FORM_CALL).then((r) => r.data),

  update: (accountId: string, id: number, body: ProjectRequest) =>
    apiService
      .put<ApiResponse<Project>>(`${API_URLS.PROJECTS}/${id}`, { ...body, accountId }, FORM_CALL)
      .then((r) => r.data),

  /** Soft delete; the backend also removes the project's active partner assignments. */
  remove: (accountId: string, id: number) => apiService.delete<unknown>(`${API_URLS.PROJECTS}/account/${accountId}/${id}`),
};
