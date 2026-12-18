import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../store';
import { selectAuth, selectAuthorities } from '../../store/authStore';
import { hasAnyPermission } from '../utils/permissionUtils';
import { PageSkeleton } from '../components/Skeleton/Skeleton';
import { ROUTES } from '../constants/appConstants';

interface PermissionGuardProps {
  /** The user needs at least one of these permissions. */
  permissions: readonly string[];
  children?: ReactNode;
}

/** UX gate only: the backend rejects the same requests for users without the permission. */
export function PermissionGuard({ permissions, children }: PermissionGuardProps) {
  const { authenticationInitialized, isAuthenticated } = useAppSelector(selectAuth);
  const authorities = useAppSelector(selectAuthorities);
  const location = useLocation();

  if (!authenticationInitialized) return <PageSkeleton />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  if (!hasAnyPermission(authorities, permissions)) return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  return children ?? <Outlet />;
}
