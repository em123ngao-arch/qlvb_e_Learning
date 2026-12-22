import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'organizations', path: '/organizations', matches: (p) => p.startsWith('/organizations') },
] satisfies ModulePage[];
