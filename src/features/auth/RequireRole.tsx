import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import { Spinner } from '@/components/common';
import type { Enums } from '@/lib/database.types';

/** Rota protegida por papel. Sem login, manda para /entrar e volta depois. */
export function RequireRole({ roles }: { roles: Enums<'user_role'>[] }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner className="py-24" />;
  if (!user) {
    return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!profile || !roles.includes(profile.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
