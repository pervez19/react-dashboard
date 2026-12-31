import { lazy, Suspense } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Outlet, RouterProvider, createMemoryRouter, useLocation } from 'react-router-dom';
import { SideMenu } from '../../core/components/SideMenu/SideMenu';
import { Role } from '../../core/enums/RoleEnum';
import { SLOW, renderApp } from '../mocks/accessManagement';
import { makeJwt, makeUser, storeWithSession } from '../../setupTests';
import type { NavGroup, NavItem } from '../../shared/types/sharedTypes';

const items: NavItem[] = [
  { label: 'Overview', to: '/dashboard' },
  { label: 'Reports', to: '/reports', roles: [Role.MANAGER] },
  { label: 'Administration', to: '/admin', roles: [Role.ADMIN, Role.SUPER_ADMIN] },
];

const renderFor = (roles: Role[], path = '/dashboard') =>
  render(
    <Provider store={storeWithSession({ accessToken: 'at', user: makeUser({ roles }) })}>
      <MemoryRouter initialEntries={[path]}>
        <SideMenu items={items} />
      </MemoryRouter>
    </Provider>,
  );

const desktopNav = () => within(screen.getByRole('navigation', { name: 'Dashboard' }));

describe('SideMenu', () => {
  it('shows only items the user has a role for', () => {
    renderFor([Role.USER, Role.MANAGER]);
    const nav = desktopNav();
    expect(nav.getByRole('link', { name: 'Overview' })).toBeInTheDocument();
    expect(nav.getByRole('link', { name: 'Reports' })).toBeInTheDocument();
    expect(nav.queryByRole('link', { name: 'Administration' })).not.toBeInTheDocument();
  });

  it('shows admin items to admins', () => {
    renderFor([Role.SUPER_ADMIN]);
    expect(desktopNav().getByRole('link', { name: 'Administration' })).toBeInTheDocument();
    expect(desktopNav().queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument();
  });

  it('shows permission items only to users with the permission', () => {
    const withPermissions: NavItem[] = [
      { label: 'Partners', to: '/partners', permissions: ['read-partners'] },
      { label: 'Audit Logs', to: '/audit', permissions: ['read-audit-logs'] },
    ];
    const accessToken = makeJwt(3600, { authorities: ['read-partners'] });
    render(
      <Provider store={storeWithSession({ accessToken, user: makeUser() })}>
        <MemoryRouter>
          <SideMenu items={withPermissions} />
        </MemoryRouter>
      </Provider>,
    );
    const nav = desktopNav();
    expect(nav.getByRole('link', { name: 'Partners' })).toBeInTheDocument();
    expect(nav.queryByRole('link', { name: 'Audit Logs' })).not.toBeInTheDocument();
  });

  it('opens a submenu with only the allowed pages; a submenu without any is hidden', async () => {
    const groups: NavGroup[] = [
      {
        label: 'Administration',
        icon: <svg />,
        items: [
          { label: 'Users', to: '/users', permissions: ['read-users'] },
          { label: 'Roles', to: '/roles', permissions: ['read-roles'] },
          { label: 'Permissions', to: '/permissions', permissions: ['read-permissions'] },
        ],
      },
      { label: 'Partners & Projects', icon: <svg />, items: [{ label: 'Partners', to: '/partners', permissions: ['read-partners'] }] },
    ];
    const accessToken = makeJwt(3600, { authorities: ['read-users', 'read-roles'] });
    render(
      <Provider store={storeWithSession({ accessToken, user: makeUser() })}>
        <MemoryRouter initialEntries={['/roles/7']}>
          <SideMenu items={groups} />
        </MemoryRouter>
      </Provider>,
    );
    expect(screen.queryByRole('button', { name: 'Partners & Projects' })).not.toBeInTheDocument();
    const button = desktopNav().getByRole('button', { name: 'Administration' });
    expect(button).toHaveClass('active'); // a page of this submenu is open
    expect(screen.queryByRole('button', { name: 'Open submenu' })).not.toBeInTheDocument(); // only after closing one

    await userEvent.click(button);
    const panel = within(await screen.findByRole('navigation', { name: 'Administration' }));
    expect(panel.getAllByRole('link').map((item) => item.textContent)).toEqual(['Users', 'Roles']);
    expect(panel.getByRole('link', { name: 'Roles' })).toHaveAttribute('aria-current', 'page');

    // It stays open after choosing a page; its own button closes and opens it.
    await userEvent.click(panel.getByRole('link', { name: 'Users' }));
    expect(panel.getByRole('link', { name: 'Users' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Close submenu' }));
    expect(screen.queryByRole('navigation', { name: 'Administration' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open submenu' }));
    expect(screen.getByRole('navigation', { name: 'Administration' })).toBeInTheDocument();
  });

  it('opens the first allowed page of a submenu, or its defaultTo page; stays when already on one of its pages', async () => {
    const pages = [
      { label: 'Users', to: '/users', permissions: ['read-users'] },
      { label: 'Roles', to: '/roles' },
      { label: 'Permissions', to: '/permissions' },
    ];
    const groups: NavGroup[] = [
      { label: 'First', icon: <svg />, items: pages },
      { label: 'Chosen', icon: <svg />, items: [{ label: 'Partners', to: '/partners' }, { label: 'Projects', to: '/projects' }], defaultTo: '/projects' },
      { label: 'Not allowed', icon: <svg />, items: [{ label: 'Secret', to: '/secret', permissions: ['x'] }, { label: 'Logs', to: '/logs' }], defaultTo: '/secret' },
    ];
    const Path = () => <p data-testid="path">{useLocation().pathname}</p>;
    render(
      <Provider store={storeWithSession({ accessToken: makeJwt(3600, { authorities: [] }), user: makeUser() })}>
        <MemoryRouter initialEntries={['/permissions/7']}>
          <SideMenu items={groups} />
          <Path />
        </MemoryRouter>
      </Provider>,
    );
    const clickAndExpect = async (label: string, path: string) => {
      await userEvent.click(desktopNav().getByRole('button', { name: label }));
      expect(screen.getByTestId('path')).toHaveTextContent(path);
    };
    await clickAndExpect('First', '/permissions/7'); // already on one of its pages
    await clickAndExpect('Chosen', '/projects');
    await clickAndExpect('Not allowed', '/logs');
    await clickAndExpect('First', '/roles'); // Users is not allowed
    await clickAndExpect('First', '/roles'); // closes, page stays
  });

  it('hides the submenu and its button on pages outside it: the app icon (welcome page) and entries without a submenu', async () => {
    const entries = [{ label: 'Overview', to: '/dashboard' }, { label: 'Administration', icon: <svg />, items: [{ label: 'Users', to: '/users' }] }];
    const Path = () => <p data-testid="path">{useLocation().pathname}</p>;
    render(
      <Provider store={storeWithSession({ accessToken: 'at', user: makeUser() })}>
        <MemoryRouter initialEntries={['/users']}>
          <SideMenu items={entries} />
          <Path />
        </MemoryRouter>
      </Provider>,
    );
    for (const [link, path] of [['Partner Organization', '/welcome'], ['Overview', '/dashboard']]) {
      await userEvent.click(screen.getByRole('button', { name: 'Administration' }));
      expect(screen.getByRole('button', { name: 'Close submenu' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('link', { name: link }));
      expect(screen.getByTestId('path')).toHaveTextContent(path);
      expect(screen.queryByRole('button', { name: /submenu/ })).not.toBeInTheDocument();
      expect(screen.queryByRole('navigation', { name: 'Administration' })).not.toBeInTheDocument();
    }
  });

  it('keeps the same panel, open, when switching submenus, also while the new page is still loading', async () => {
    let loaded = () => {};
    const LazyPage = lazy(() => new Promise<{ default: () => JSX.Element }>((resolve) => {
      loaded = () => resolve({ default: () => <p>Partners page</p> });
    }));
    const entries = [
      { label: 'Administration', icon: <svg />, items: [{ label: 'Users', to: '/users' }] },
      { label: 'Work', icon: <svg />, items: [{ label: 'Partners', to: '/partners' }] },
    ];
    const Layout = () => <><SideMenu items={entries} /><Suspense><Outlet /></Suspense></>;
    const router = createMemoryRouter(
      [{ element: <Layout />, children: [{ path: '/users', element: <p>Users page</p> }, { path: '/partners', element: <LazyPage /> }] }],
      { initialEntries: ['/users'] },
    );
    render(<Provider store={storeWithSession({ accessToken: 'at', user: makeUser() })}><RouterProvider router={router} /></Provider>);
    await userEvent.click(screen.getByRole('button', { name: 'Administration' }));
    const panel = screen.getByRole('navigation', { name: 'Administration' });

    await userEvent.click(screen.getByRole('button', { name: 'Work' }));
    expect(screen.queryByText('Partners page')).not.toBeInTheDocument(); // not loaded yet
    expect(screen.getByRole('navigation', { name: 'Work' })).toBe(panel); // same element: it does not slide in again
    expect(screen.getByRole('button', { name: 'Close submenu' })).toBeInTheDocument();

    await act(async () => loaded());
    expect(await screen.findByText('Partners page')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Work' })).toBe(panel);

    await act(() => router.navigate(-1)); // the list follows the page
    expect(screen.getByRole('navigation', { name: 'Administration' })).toBe(panel);
  });

  it('covers the page on small screens: closes after choosing a page or tapping outside', async () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) => ({ ...matchMedia(query), matches: query.includes('max-width') });
    const entries = [{ label: 'Administration', icon: <svg />, items: [{ label: 'Users', to: '/users' }, { label: 'Roles', to: '/roles' }] }];
    const { container } = render(
      <Provider store={storeWithSession({ accessToken: 'at', user: makeUser() })}>
        <MemoryRouter initialEntries={['/users']}><SideMenu items={entries} /></MemoryRouter>
      </Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Administration' }));
    await userEvent.click(screen.getByRole('link', { name: 'Roles' }));
    expect(screen.queryByRole('navigation', { name: 'Administration' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Open submenu' }));
    expect(screen.getByRole('navigation', { name: 'Administration' })).toBeInTheDocument();
    await userEvent.click(container.querySelector('.MuiBackdrop-root')!);
    expect(screen.queryByRole('navigation', { name: 'Administration' })).not.toBeInTheDocument();
    window.matchMedia = matchMedia;
  });

  it('shows the welcome page to every signed-in user, without any permission', async () => {
    const app = renderApp('/welcome', []);
    expect(await screen.findByText('Welcome, Ada Lovelace', {}, SLOW)).toBeInTheDocument();
    app.cleanup();
  });

  it('marks the current route as active, also on its sub-pages', () => {
    renderFor([Role.MANAGER], '/reports/7');
    expect(desktopNav().getByRole('link', { name: 'Reports' })).toHaveAttribute('aria-current', 'page');
    expect(desktopNav().getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });

  it('shows icons only, with the name as tooltip and accessible name; brand, theme switch and profile at hand', () => {
    renderFor([Role.USER]);
    expect(screen.getByRole('link', { name: 'Partner Organization' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Dark mode' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByText('Overview')).not.toBeInTheDocument(); // no visible label until hover
  });

  it('shows the menu name in a tooltip on hover', async () => {
    renderFor([Role.USER]);
    await userEvent.hover(desktopNav().getByRole('link', { name: 'Overview' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Overview');
  });
});
