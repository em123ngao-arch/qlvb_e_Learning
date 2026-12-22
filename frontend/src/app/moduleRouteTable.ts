import type { ModuleRoute } from './moduleRoutes';

export const MODULE_ROUTES: ModuleRoute[] = Object.values(
  import.meta.glob<ModuleRoute[]>(['../pages/*/routes.ts'], { eager: true, import: 'default' })
).flat();
