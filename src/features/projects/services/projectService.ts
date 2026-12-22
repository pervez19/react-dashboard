import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { Project, ProjectRequest } from '../types/projectTypes';

type ListParams = Record<string, string | number>;

// Create/update errors are shown inside the form, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

// The backend takes the account from the access token: it is never sent in the URL or the body.
export const projectService = {
  list: (params: ListParams, signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<Page<Project>>>(API_URLS.PROJECTS, { params, signal })
      .then((r) => r.data),

  get: (id: number | string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Project>>(`${API_URLS.PROJECTS}/${id}`, { signal }).then((r) => r.data),

  create: (body: ProjectRequest) =>
    apiService.post<ApiResponse<Project>>(API_URLS.PROJECTS, body, FORM_CALL).then((r) => r.data),

  update: (id: number, body: ProjectRequest) =>
    apiService
      .put<ApiResponse<Project>>(`${API_URLS.PROJECTS}/${id}`, body, FORM_CALL)
      .then((r) => r.data),

  /** Soft delete; the backend also removes the project's active partner assignments. */
  remove: (id: number) => apiService.delete<unknown>(`${API_URLS.PROJECTS}/${id}`),
};
