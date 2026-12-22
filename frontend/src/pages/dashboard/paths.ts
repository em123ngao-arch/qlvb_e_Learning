import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'dashboard', path: '/dashboard', matches: (p) => p === '/' || p.startsWith('/dashboard') },
] satisfies ModulePage[];
