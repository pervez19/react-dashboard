import { authService, sessionHint } from '../../core/services/authService';
import { API_URLS } from '../../core/constants/apiUrls';
import { Role } from '../../core/enums/RoleEnum';
import { ApiError } from '../../core/interceptors/errorInterceptor';
import { delay, loginBody, makeUser, mockApi } from '../../setupTests';

const body = (c: { data?: unknown }) => (c.data ? JSON.parse(c.data as string) : undefined);

describe('authService', () => {
  const user = makeUser({ roles: [Role.ADMIN], permissions: ['user:read'] });

  it('login unwraps the envelope, maps the user and stores no token', async () => {
    const calls = mockApi(() => ({ status: 200, data: loginBody('at', user) }));
    await expect(authService.login({ email: user.email, password: 'pw' })).resolves.toEqual({ accessToken: 'at', user });
    expect(calls[0]).toMatchObject({ url: API_URLS.AUTH.LOGIN, method: 'post', skipAuthRefresh: true });
    expect(body(calls[0]!)).toEqual({ email: user.email, password: 'pw' });
    expect({ ...localStorage, ...sessionStorage }).toEqual({ 'auth.hasSession': '1' });
  });

  it('maps Spring authorities to roles and drops unknown ones', async () => {
    const raw = loginBody('at', user);
    raw.data.roles = ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_ROOT', 'USER'];
    mockApi(() => ({ status: 200, data: raw }));
    const { user: parsed } = await authService.login({ email: user.email, password: 'pw' });
    expect(parsed.roles).toEqual([Role.ADMIN, Role.MANAGER, Role.USER]);
  });

  it.each([
    ['a non-success envelope', { status: 'error', message: 'Bad credentials', data: null }],
    ['a missing token', { ...loginBody(), data: { ...loginBody().data, token: '' } }],
    ['a missing uuid', { ...loginBody(), data: { ...loginBody().data, uuid: undefined } }],
  ])('login rejects %s and stores nothing', async (_case, data) => {
    mockApi(() => ({ status: 200, data }));
    await expect(authService.login({ email: 'a@b.co', password: 'pw' })).rejects.toBeInstanceOf(ApiError);
    expect(sessionHint.exists()).toBe(false);
  });

  it('refresh relies on the cookie: no token in the request body', async () => {
    sessionHint.set();
    const calls = mockApi(() => ({ status: 200, data: loginBody('new', user) }));
    await expect(authService.refreshAccessToken()).resolves.toEqual({ accessToken: 'new', user });
    expect(calls[0]).toMatchObject({ url: API_URLS.AUTH.REFRESH, method: 'post', withCredentials: true });
    expect(body(calls[0]!)).toBeUndefined();
    expect(sessionHint.exists()).toBe(true);
  });

  it('refresh waits for its turn when another tab is refreshing', async () => {
    sessionHint.set();
    let otherTabDone = () => {};
    const otherTab = new Promise<void>((resolve) => (otherTabDone = resolve));
    const request = jest.fn(async (_name: string, run: () => Promise<unknown>) => otherTab.then(run));
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true });
    try {
      const calls = mockApi(() => ({ status: 200, data: loginBody('new', user) }));
      const refresh = authService.refreshAccessToken();
      await delay(5);
      expect(calls).toHaveLength(0);
      otherTabDone();
      await expect(refresh).resolves.toMatchObject({ accessToken: 'new' });
      expect(request).toHaveBeenCalledWith('auth-refresh', expect.any(Function));
    } finally {
      Reflect.deleteProperty(navigator, 'locks');
    }
  });

  it('refresh is single-flight: concurrent callers share one request (rotation-safe)', async () => {
    sessionHint.set();
    const calls = mockApi(async () => {
      await delay(10);
      return { status: 200, data: loginBody('new', user) };
    });
    const results = await Promise.all([authService.refreshAccessToken(), authService.refreshAccessToken()]);
    expect(calls).toHaveLength(1);
    expect(results[0]).toBe(results[1]);
  });

  it('refresh without a session fails fast, without a network call', async () => {
    const calls = mockApi(() => ({ status: 200, data: loginBody() }));
    await expect(authService.refreshAccessToken()).rejects.toMatchObject({ status: 401, code: 'NO_REFRESH_TOKEN' });
    expect(calls).toHaveLength(0);
  });

  it('a rejected refresh forgets the session', async () => {
    sessionHint.set();
    mockApi(() => ({ status: 401 }));
    await expect(authService.refreshAccessToken()).rejects.toBeDefined();
    expect(sessionHint.exists()).toBe(false);
  });

  it('logout calls the server and forgets the session', async () => {
    sessionHint.set();
    const calls = mockApi(() => ({ status: 200, data: { status: 'success', message: 'Logout Successful', data: null } }));
    await authService.logout();
    expect(calls[0]).toMatchObject({ url: API_URLS.AUTH.LOGOUT, method: 'post' });
    expect(sessionHint.exists()).toBe(false);
  });

  it('logout forgets the session even when the server call fails', async () => {
    sessionHint.set();
    mockApi(() => ({ status: 500 }));
    await expect(authService.logout()).rejects.toBeDefined();
    expect(sessionHint.exists()).toBe(false);
  });

  it('checkAuthentication restores the session after a page reload', async () => {
    sessionHint.set();
    mockApi(() => ({ status: 200, data: loginBody('restored', user) }));
    await expect(authService.checkAuthentication()).resolves.toEqual({ accessToken: 'restored', user });
  });

  it('checkAuthentication returns null when nothing is stored', async () => {
    await expect(authService.checkAuthentication()).resolves.toBeNull();
  });
});
