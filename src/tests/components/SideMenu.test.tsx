import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { SideMenu } from '../../core/components/SideMenu/SideMenu';
import { Role } from '../../core/enums/RoleEnum';
import { makeJwt, makeUser, storeWithSession } from '../../setupTests';
import type { NavItem } from '../../shared/types/sharedTypes';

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
