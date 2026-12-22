import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'positions', path: '/positions', matches: (p) => p.startsWith('/positions') },
] satisfies ModulePage[];
