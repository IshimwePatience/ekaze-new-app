import { ReactNode, useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
  let user: any = null;
  try {
    user = userStr ? JSON.parse(userStr) : null;
  } catch {
    user = null;
  }

  if (!token) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  // Check if user has the required role
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    const roleRoutes: Record<string, string> = {
      admin: ROUTES.ADMIN_DASHBOARD,
      employer: ROUTES.EMPLOYER_DASHBOARD,
      worker: ROUTES.WORKER_DASHBOARD,
      police: ROUTES.POLICE_DASHBOARD,
      company: ROUTES.COMPANY_DASHBOARD,
      supervisor: ROUTES.SUPERVISOR_DASHBOARD,
    };

    return <Navigate to={roleRoutes[user.role] || ROUTES.HOME} replace />;
  }

  // Prompt once per login session if MFA is not yet enabled
  if (user && !user.mfa_enabled) {
    const sessionKey = `mfa_post_login_shown_${user.id}`;
    const hasBeenShown = sessionStorage.getItem(sessionKey);
    const skipped = sessionStorage.getItem('mfa_prompt_skipped');
    if (!hasBeenShown && !skipped) {
      sessionStorage.setItem(sessionKey, 'true');
      return <Navigate to="/mfa-setup" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;