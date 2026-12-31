import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '../../core/providers/AppProviders';
import { routes } from '../../routes';
import { apiClient } from '../../core/services/apiService';
import { setupAuthInterceptor } from '../../core/interceptors/authInterceptor';
import { setupErrorInterceptor } from '../../core/interceptors/errorInterceptor';
import { API_URLS } from '../../core/constants/apiUrls';
import { Role } from '../../core/enums/RoleEnum';
import { makeStore } from '../../store';
import { loginBody, makeJwt, makeUser, mockApi, type MockHandler, type MockReply } from '../../setupTests';

// Shared by the user and role page tests: a small fake authentication-services and a signed-in app.

export const ok = (data: unknown): MockReply => ({ status: 200, data: { status: 'success', message: 'ok', data } });
const page = (content: unknown[]) => ({ content, currentPage: 0, pageSize: 10, totalPage: 1, totalRecord: content.length });
export const SLOW = { timeout: 10000 };

const OWNER = { id: 1, name: 'Olive Owner', email: 'olive@example.com', roles: ['ROLE_SUPER_ADMIN'], roleIds: [10], enabled: true, createdAt: 1734500000000 };
const ME = { id: 2, name: 'Ada Lovelace', email: 'ada@example.com', roles: ['ROLE_ADMIN'], roleIds: [11], enabled: true, createdAt: 1734500000000 };
const BOB = { id: 3, name: 'Bob Brown', email: 'bob@example.com', roles: ['ROLE_ADMIN'], roleIds: [11], enabled: true, createdAt: 1734500000000 };
export const ROLES = [
  { id: 10, name: 'Super Admin', code: 'ROLE_SUPER_ADMIN', description: null, isDefault: true },
  { id: 11, name: 'Office admin', code: 'ROLE_ADMIN', description: null, isDefault: true },
  { id: 12, name: 'Editor', code: 'ROLE_CUSTOM', description: 'Edits partners', isDefault: false },
];
export const PERMISSION_ROWS = [
  { id: 21, name: 'Read users', value: 'read-users', description: null },
  { id: 22, name: 'Read user', value: 'read-user', description: null },
  { id: 23, name: 'Delete partner', value: 'delete-partner', description: null },
];
export const ADMIN = ['read-users', 'read-user', 'create-user', 'update-user', 'delete-user', 'read-roles', 'create-role', 'update-role', 'delete-role', 'read-permissions', 'assign-role-permissions'];

export const server: MockHandler = (c) => {
  if (c.url === API_URLS.USERS && c.method === 'get') return ok(page([OWNER, ME, BOB]));
  if (c.url === API_URLS.USERS) return ok({ ...BOB, id: 4 });
  if (c.url === API_URLS.ROLES && c.method === 'get') return ok(c.params.isPagedResult === false ? ROLES : page(ROLES));
  if (c.url === API_URLS.ROLES) return ok({ ...ROLES[2], ...body(c), id: 12 });
  const role = ROLES.find((r) => c.url === `${API_URLS.ROLES}/${r.id}`);
  if (role) return c.method === 'delete' ? { status: 204 } : ok(role);
  if (c.url === API_URLS.PERMISSIONS) return ok(c.params.isPagedResult === false ? PERMISSION_ROWS : page(PERMISSION_ROWS));
  const permissionsUrl = c.url?.match(/^\/v1\/roles\/(\d+)\/permissions$/);
  // Office admin has two permissions, Editor only the first of them.
  if (permissionsUrl) return ok(PERMISSION_ROWS.slice(0, permissionsUrl[1] === '11' ? 2 : 1));
  if (/\/(roles|activate|deactivate)$/.test(c.url ?? '') && c.method === 'put') return ok(BOB);
  const user = [OWNER, ME, BOB].find((u) => c.url === `${API_URLS.USERS}/${u.id}`);
  if (user) return c.method === 'delete' ? { status: 204 } : ok(user);
  return { status: 404 };
};

/** Signed in as Ada (ada@example.com), an admin unless `role` says otherwise. */
export function renderApp(path: string, authorities = ADMIN, role = Role.ADMIN, handler = server) {
  localStorage.setItem('auth.hasSession', '1');
  const token = makeJwt(3600, { authorities });
  const session = loginBody(token, makeUser({ roles: [role] }));
  const calls = mockApi((c) => (c.url === API_URLS.AUTH.REFRESH ? { status: 200, data: session } : handler(c)));
  const store = makeStore();
  const ejectAuth = setupAuthInterceptor(apiClient, store);
  const ejectError = setupErrorInterceptor(apiClient);
  render(
    <AppProviders store={store}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </AppProviders>,
  );
  return { calls, cleanup: () => (ejectAuth(), ejectError()) };
}

export const body = (call?: { data?: unknown }) => JSON.parse(call!.data as string);
