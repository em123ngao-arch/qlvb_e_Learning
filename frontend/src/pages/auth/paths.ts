import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'dashboard', path: '/login', matches: (p) => p.startsWith('/login') },
] satisfies ModulePage[];
