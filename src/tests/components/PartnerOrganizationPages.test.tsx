import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '../../core/providers/AppProviders';
import { routes } from '../../routes';
import { apiClient } from '../../core/services/apiService';
import { setupAuthInterceptor } from '../../core/interceptors/authInterceptor';
import { setupErrorInterceptor } from '../../core/interceptors/errorInterceptor';
import { notificationService } from '../../core/services/notificationService';
import { API_URLS } from '../../core/constants/apiUrls';
import { ROUTES } from '../../core/constants/appConstants';
import { makeStore } from '../../store';
import { loginBody, makeJwt, mockApi, type MockHandler, type MockReply } from '../../setupTests';

const ok = (data: unknown): MockReply => ({ status: 200, data: { status: 'success', message: 'ok', data } });

const PARTNER = {
  id: 7, organizationName: 'Acme Foundation', organizationCode: 'ACME-01', organizationType: 'NGO', status: 'ACTIVE',
  description: null, contactPerson: 'Jane Roe', email: 'jane@acme.org', phone: null, address: null, country: 'Kenya',
  website: null, version: 0, createdBy: 'ada@example.com', createdAt: 1734500000000, updatedBy: null, updatedAt: 1734500000000,
};
// The first page load is lazy (code-split); under a full parallel test run it can take a few seconds.
const SLOW = { timeout: 10000 };
const page = (content: unknown[]) => ({ content, page: 0, size: 10, totalElements: content.length, totalPages: 1, first: true, last: true });

/** Real providers, guards, interceptors and routes; the session is restored with a token carrying `authorities`. */
// The test user (makeUser) belongs to account "acc-1".
const PARTNER_LIST_URL = `${API_URLS.PARTNERS}/account/acc-1`;

function renderApp(path: string, authorities: string[], handler: MockHandler) {
  sessionStorage.setItem('auth.refreshToken', 'rt');
  const token = makeJwt(3600, { authorities });
  const calls = mockApi((config) => (config.url === API_URLS.AUTH.REFRESH ? { status: 200, data: loginBody(token) } : handler(config)));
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

describe('Partner Organization pages', () => {
  let cleanup = () => {};
  beforeEach(() => notificationService.clear());
  afterEach(() => cleanup());

  it('lists partners from the API, with actions matching the permissions', async () => {
    const app = renderApp(ROUTES.PARTNERS, ['read-partners'], (c) =>
      c.url === PARTNER_LIST_URL ? ok(page([PARTNER])) : { status: 404 });
    cleanup = app.cleanup;

    expect(await screen.findByText('Acme Foundation', {}, SLOW)).toBeInTheDocument();
    // View runs on row click, so it has no button; Edit/Delete need permissions the user lacks.
    expect(screen.queryByRole('button', { name: 'View' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create partner' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    // multi-tenant: the signed-in user's account is in the URL
    expect(app.calls.find((c) => c.url === PARTNER_LIST_URL)?.params).toMatchObject({ page: 0, size: 10, sortBy: 'createdAt' });
  });

  it('lists the partner\'s projects on its details page, read only even for users who may change them', async () => {
    const assignment = {
      id: 3, partnerId: 7, partnerName: 'Acme Foundation', partnerCode: 'ACME-01', projectId: 9, projectName: 'Clean Water',
      projectCode: 'CW-01', relationshipType: 'IMPLEMENTING_PARTNER', assignedDate: '2026-12-01', remarks: null, status: 'ACTIVE',
      createdBy: 'ada@example.com', createdAt: 1734500000000,
    };
    const permissions = ['read-partners', 'read-partner-projects', 'assign-partner-project', 'update-partner-project', 'remove-partner-project'];
    const app = renderApp('/partners/7', permissions, (c) => {
      if (c.url === `${PARTNER_LIST_URL}/7`) return ok(PARTNER);
      if (c.url === `${PARTNER_LIST_URL}/7/projects`) return ok(page([assignment]));
      return { status: 404 };
    });
    cleanup = app.cleanup;

    expect(await screen.findByText('Clean Water', {}, SLOW)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Assign to project' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument(); // the partner's own Edit is a link
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument();
  });

  it('sends users without the permission to the access-denied page', async () => {
    const app = renderApp(ROUTES.PARTNERS, ['read-projects'], () => ({ status: 404 }));
    cleanup = app.cleanup;
    expect(await screen.findByText('Access denied', {}, SLOW)).toBeInTheDocument();
  });

  it('shows the dashboard figures', async () => {
    const overview = {
      totalPartners: 12, activePartners: 9, inactivePartners: 2, suspendedPartners: 1, totalProjects: 30,
      plannedProjects: 4, ongoingProjects: 17, completedProjects: 6, onHoldProjects: 2, cancelledProjects: 1,
    };
    const app = renderApp(ROUTES.DASHBOARD, ['read-partner-dashboard'], (c) => {
      if (c.url?.endsWith('/overview')) return ok(overview);
      if (c.url?.endsWith('/project-statistics')) {
        return ok({ byStatus: [{ label: 'ONGOING', count: 17 }], byPartner: [{ partnerId: 7, partnerName: 'Acme Foundation', count: 5 }] });
      }
      if (c.url?.endsWith('/recent')) return ok({ recentPartners: [PARTNER], recentProjects: [] });
      return { status: 404 };
    });
    cleanup = app.cleanup;

    const ongoingCard = (await screen.findByText('Ongoing projects', {}, SLOW)).closest('.MuiCard-root') as HTMLElement;
    expect(within(ongoingCard).getByText('17')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Ongoing: 17' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Acme Foundation: 5' })).toBeInTheDocument();
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
  });

  it('shows server validation errors next to the fields', async () => {
    const app = renderApp(ROUTES.PARTNER_NEW, ['create-partner'], (c) =>
      c.method === 'post' && c.url === API_URLS.PARTNERS
        ? { status: 400, data: { status: 'error', code: '400', message: 'Validation failed', errors: { organizationCode: 'Organization code already exists' } } }
        : { status: 404 });
    cleanup = app.cleanup;
    const user = userEvent.setup({ delay: null }); // no pause between keystrokes: keeps this test fast

    await user.type(await screen.findByRole('textbox', { name: /organization name/i }, SLOW), 'Acme Foundation');
    await user.type(screen.getByRole('textbox', { name: /organization code/i }), 'ACME-01');
    await user.click(screen.getByRole('combobox', { name: /organization type/i }));
    await user.click(await screen.findByRole('option', { name: 'NGO' }));
    await user.click(screen.getByRole('button', { name: 'Create partner' }));

    expect(await screen.findByText('Organization code already exists')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Please fix the highlighted fields.');
    const sent = JSON.parse(app.calls.find((c) => c.method === 'post' && c.url === API_URLS.PARTNERS)!.data as string);
    expect(sent).toMatchObject({ accountId: 'acc-1', organizationName: 'Acme Foundation', organizationCode: 'ACME-01', organizationType: 'NGO', status: 'ACTIVE', email: null });
  }, 30000); // lazy page load + MUI select take several seconds under a full parallel run
});
