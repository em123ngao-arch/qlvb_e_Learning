import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'settings', path: '/settings', matches: (p) => p.startsWith('/settings') },
] satisfies ModulePage[];
