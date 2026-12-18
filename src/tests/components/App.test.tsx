import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '../../core/providers/AppProviders';
import { routes } from '../../routes';
import { apiClient } from '../../core/services/apiService';
import { setupAuthInterceptor } from '../../core/interceptors/authInterceptor';
import { setupErrorInterceptor } from '../../core/interceptors/errorInterceptor';
import { notificationService } from '../../core/services/notificationService';
import { API_URLS } from '../../core/constants/apiUrls';
import { makeStore } from '../../store';
import { loginBody, makeJwt, makeUser, mockApi, type MockHandler } from '../../setupTests';

/** An access token that may open the dashboard (the landing page after sign-in). */
const DASHBOARD_TOKEN = makeJwt(3600, { authorities: ['read-partner-dashboard'] });

/** Integration: real store, providers, guards, interceptors and routes; only HTTP is faked. */
function renderApp(path: string, handler: MockHandler) {
  const calls = mockApi(handler);
  const store = makeStore();
  const ejectAuth = setupAuthInterceptor(apiClient, store);
  const ejectError = setupErrorInterceptor(apiClient);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders store={store}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { calls, store, router, cleanup: () => (ejectAuth(), ejectError()) };
}

async function signInViaForm(email: string) {
  await userEvent.type(await screen.findByLabelText(/email/i), email);
  await userEvent.type(screen.getByLabelText(/password/i), 'Secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

const onlyAuthCalls = (calls: { url?: string }[]) =>
  calls.every((c) => Object.values(API_URLS.AUTH).includes(c.url as never));

describe('App (integration)', () => {
  let cleanup = () => {};
  beforeEach(() => notificationService.clear());
  afterEach(() => cleanup());

  it('keeps the user signed in across a page reload (session restored from the stored refresh token)', async () => {
    sessionStorage.setItem('auth.refreshToken', 'rt-from-before-reload');
    const app = renderApp('/dashboard', (c) =>
      c.url === API_URLS.AUTH.REFRESH ? { status: 200, data: loginBody(DASHBOARD_TOKEN) } : { status: 404 },
    );
    cleanup = app.cleanup;

    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument(); // no protected flash
    // Lazy layout: allow for a slow first load under a full parallel test run.
    expect(await screen.findByRole('button', { name: 'Account menu' }, { timeout: 10000 })).toBeInTheDocument();
    expect(app.router.state.location.pathname).toBe('/dashboard');
    expect(app.store.getState().auth.accessToken).toBe(DASHBOARD_TOKEN);
    const refreshCalls = app.calls.filter((c) => c.url === API_URLS.AUTH.REFRESH);
    expect(refreshCalls).toHaveLength(1);
    expect(JSON.parse(refreshCalls[0]!.data as string)).toEqual({ refreshToken: 'rt-from-before-reload' });
    expect(sessionStorage.getItem('auth.refreshToken')).toBe(`rt-for-${DASHBOARD_TOKEN}`); // rotated
    expect(Object.values({ ...sessionStorage })).not.toContain(DASHBOARD_TOKEN); // access token is never stored
  });

  it('without a stored session, redirects to login, then back to the requested page after signing in', async () => {
    const user = makeUser();
    const app = renderApp('/dashboard', (c) => {
      if (c.url === API_URLS.AUTH.REFRESH) return { status: 401 };
      if (c.url === API_URLS.AUTH.LOGIN) return { status: 200, data: loginBody(DASHBOARD_TOKEN, user) };
      return { status: 404 };
    });
    cleanup = app.cleanup;

    await signInViaForm(user.email);

    expect(await screen.findByRole('button', { name: 'Account menu' })).toBeInTheDocument();
    expect(app.router.state.location.pathname).toBe('/dashboard');
    expect(app.calls.some((c) => c.url === API_URLS.AUTH.REFRESH)).toBe(false); // nothing to restore
    expect(sessionStorage.getItem('auth.refreshToken')).toBe(`rt-for-${DASHBOARD_TOKEN}`);
  });

  it.each(['/partners', '/no-such-page', '/login'])('sends a guest who opens %s to the login page at the base URL', async (path) => {
    const app = renderApp(path, () => ({ status: 401 }));
    cleanup = app.cleanup;

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(app.router.state.location.pathname).toBe('/');
    expect(onlyAuthCalls(app.calls)).toBe(true);
  });

  it('validates the login form before calling the API', async () => {
    const app = renderApp('/', () => ({ status: 401 }));
    cleanup = app.cleanup;

    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(app.calls.some((c) => c.url === API_URLS.AUTH.LOGIN)).toBe(false);
  });

  it('shows an inline error for wrong credentials', async () => {
    cleanup = renderApp('/', () => ({ status: 401 })).cleanup;
    await userEvent.type(await screen.findByLabelText(/email/i), 'ada@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
  });

  it('sends signed-in users without the dashboard permission to the access-denied page', async () => {
    sessionStorage.setItem('auth.refreshToken', 'rt');
    const app = renderApp('/', (c) =>
      c.url === API_URLS.AUTH.REFRESH ? { status: 200, data: loginBody('at') } : { status: 404 },
    );
    cleanup = app.cleanup;
    expect(await screen.findByText('Access denied')).toBeInTheDocument();
  });

  it('sign out revokes the session on the server and returns to the login page', async () => {
    sessionStorage.setItem('auth.refreshToken', 'rt');
    const app = renderApp('/dashboard', (c) => {
      if (c.url === API_URLS.AUTH.REFRESH) return { status: 200, data: loginBody('at') };
      if (c.url === API_URLS.AUTH.LOGOUT) return { status: 200, data: { status: 'success', data: null } };
      return { status: 404 };
    });
    cleanup = app.cleanup;

    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByLabelText(/email/i)).toBeInTheDocument();
    expect(app.router.state.location.pathname).toBe('/');
    const logoutCall = app.calls.find((c) => c.url === API_URLS.AUTH.LOGOUT);
    expect(logoutCall?.headers.get('Authorization')).toBe('Bearer at');
    expect(JSON.parse(logoutCall?.data as string)).toEqual({ refreshToken: 'rt-for-at' });
    expect(sessionStorage.getItem('auth.refreshToken')).toBeNull();
  });
});
