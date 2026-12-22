import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { usePermissions } from '@lib/permissions';
import { PAGE_VIEW_PERMISSION, canViewPage } from '@lib/navPermissions';
import { pathToPageId } from '@lib/routes';

export default function PagePermissionGuard({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { loaded, can } = usePermissions();
  const pageId = pathToPageId(pathname);

  if (!PAGE_VIEW_PERMISSION[pageId]) return <>{children}</>;
  if (!loaded) return null;
  if (!canViewPage(pageId, can)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
