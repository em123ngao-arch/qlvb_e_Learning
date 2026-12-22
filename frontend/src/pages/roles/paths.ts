import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'roles', path: '/roles', matches: (p) => p.startsWith('/roles') },
] satisfies ModulePage[];
