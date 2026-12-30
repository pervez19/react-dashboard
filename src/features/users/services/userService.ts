import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { CreateUserRequest, ManagedUser, UpdateUserRequest } from '../types/userTypes';

type ListParams = Record<string, string | number>;

// Create/update errors are shown inside the form, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

// The backend takes the account from the access token: it is never sent in the URL or the body.
export const userService = {
  list: (params: ListParams, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Page<ManagedUser>>>(API_URLS.USERS, { params, signal }).then((r) => r.data),

  get: (id: number | string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<ManagedUser>>(`${API_URLS.USERS}/${id}`, { signal }).then((r) => r.data),

  create: (body: CreateUserRequest) =>
    apiService.post<ApiResponse<ManagedUser>>(API_URLS.USERS, body, FORM_CALL).then((r) => r.data),

  update: (id: number, body: UpdateUserRequest) =>
    apiService.patch<ApiResponse<ManagedUser>>(`${API_URLS.USERS}/${id}`, body, FORM_CALL).then((r) => r.data),

  /** Makes these the user's only roles. A user who loses a role is signed out and must sign in again. */
  setRoles: (id: number, roleIds: number[]) =>
    apiService.put<ApiResponse<ManagedUser>>(`${API_URLS.USERS}/${id}/roles`, roleIds, FORM_CALL).then((r) => r.data),

  activate: (id: number) => apiService.put<unknown>(`${API_URLS.USERS}/${id}/activate`),

  /** Signs the user out everywhere; they cannot sign in until activated again. */
  deactivate: (id: number) => apiService.put<unknown>(`${API_URLS.USERS}/${id}/deactivate`),

  /** Permanent; the backend also revokes the user's tokens. */
  remove: (id: number) => apiService.delete<unknown>(`${API_URLS.USERS}/${id}`),
};
