import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { AccountRole, CreateRoleRequest, Permission, UpdateRoleRequest } from '../types/roleTypes';

type ListParams = Record<string, string | number>;

// The whole list instead of one page.
const ALL = { isPagedResult: false, sortBy: 'name', sortDirection: 'ASC' } as const;

// Create/update errors are shown inside the form, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

// The backend takes the account from the access token: it is never sent in the URL or the body.
export const roleService = {
  list: (params: ListParams, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Page<AccountRole>>>(API_URLS.ROLES, { params, signal }).then((r) => r.data),

  listAll: (signal?: AbortSignal) =>
    apiService.get<ApiResponse<AccountRole[]>>(API_URLS.ROLES, { params: ALL, signal }).then((r) => r.data),

  get: (id: number | string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<AccountRole>>(`${API_URLS.ROLES}/${id}`, { signal }).then((r) => r.data),

  create: (body: CreateRoleRequest) =>
    apiService.post<ApiResponse<AccountRole>>(API_URLS.ROLES, body, FORM_CALL).then((r) => r.data),

  /** The id is in the body: PUT /v1/roles has no id in its URL. */
  update: (body: UpdateRoleRequest) =>
    apiService.put<ApiResponse<AccountRole>>(API_URLS.ROLES, body, FORM_CALL).then((r) => r.data),

  /** The backend refuses while the role is assigned to a user. */
  remove: (id: number) => apiService.delete<unknown>(`${API_URLS.ROLES}/${id}`),

  getPermissions: (roleId: number, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Permission[]>>(`${API_URLS.ROLES}/${roleId}/permissions`, { signal }).then((r) => r.data),

  /** Makes these the role's only permissions: missing ones are added, all others removed. */
  setPermissions: (roleId: number, permissionIds: number[]) =>
    apiService.put<unknown>(`${API_URLS.ROLES}/${roleId}/permissions`, permissionIds),
};
