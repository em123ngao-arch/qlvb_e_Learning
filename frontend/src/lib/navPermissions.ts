import { MAIN_MODULES } from '@lib/constants';
import { usePermissions } from '@lib/permissions';
import type { MainModule } from '@app-types/navigation';

export const PAGE_VIEW_PERMISSION: Record<string, string | readonly string[]> = {
  organizations: 'view_donvi',
  positions: 'view_chucvu',
  employees: 'view_list_cbnv',
  roles: 'view_nhomquyen',
  courses: 'view_course',
};

export function canViewPage(pageId: string, can: (codename: string) => boolean): boolean {
  const required = PAGE_VIEW_PERMISSION[pageId];
  if (!required) return true;
  return typeof required === 'string' ? can(required) : required.some((c) => can(c));
}

export function filterModulesByPermission(
  modules: MainModule[],
  loaded: boolean,
  can: (codename: string) => boolean
): MainModule[] {
  const result: MainModule[] = [];
  for (const mod of modules) {
    const subItems = mod.subItems.filter(
      (sub) => !PAGE_VIEW_PERMISSION[sub.id] || (loaded && canViewPage(sub.id, can))
    );
    if (subItems.length === 0) continue;
    const defaultPage = subItems.some((s) => s.id === mod.defaultPage) ? mod.defaultPage : subItems[0].id;
    result.push(subItems.length === mod.subItems.length ? mod : { ...mod, subItems, defaultPage });
  }
  return result;
}

export function useVisibleModules(): MainModule[] {
  const { loaded, can } = usePermissions();
  return filterModulesByPermission(MAIN_MODULES, loaded, can);
}
