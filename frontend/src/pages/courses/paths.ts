import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'courses', path: '/courses', matches: (p) => p.startsWith('/courses') },
] satisfies ModulePage[];
