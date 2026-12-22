import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ThemeMode } from '@app-types/theme';
import MainLayout from '@layouts/MainLayout';
import type { ModuleRoute } from './moduleRoutes';
import { MODULE_ROUTES } from './moduleRouteTable';
import PagePermissionGuard from './PagePermissionGuard';

function renderModuleRoute(route: ModuleRoute, guarded = false) {
  const element =
    'redirectTo' in route ? (
      <Navigate to={route.redirectTo} replace />
    ) : (
      <React.Suspense fallback={null}>
        {guarded ? (
          <PagePermissionGuard>
            <route.Component />
          </PagePermissionGuard>
        ) : (
          <route.Component />
        )}
      </React.Suspense>
    );
  return <Route key={route.path} path={route.path} element={element} />;
}

const isPublicRoute = (route: ModuleRoute) => 'Component' in route && route.public === true;

interface RouterProps {
  currentTheme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onToggleTheme?: () => void;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const checkAuth = () =>
    Boolean(localStorage.getItem('elearning_access_token') && localStorage.getItem('elearning_session'));

  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean>(checkAuth);

  React.useEffect(() => {
    const handleAuth = () => setIsAuthenticated(checkAuth());
    window.addEventListener('elearning_auth_changed', handleAuth);
    window.addEventListener('storage', handleAuth);
    return () => {
      window.removeEventListener('elearning_auth_changed', handleAuth);
      window.removeEventListener('storage', handleAuth);
    };
  }, []);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function AppRouter({ currentTheme, onSelectTheme, onToggleTheme }: RouterProps) {
  return (
    <Routes>
      {MODULE_ROUTES.filter(isPublicRoute).map((route) => renderModuleRoute(route))}

      <Route
        element={
          <ProtectedRoute>
            <MainLayout
              currentTheme={currentTheme}
              onSelectTheme={onSelectTheme}
              onToggleTheme={onToggleTheme}
            />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        {MODULE_ROUTES.filter((route) => !isPublicRoute(route)).map((route) => renderModuleRoute(route, true))}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
