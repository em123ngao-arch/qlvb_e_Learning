import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'employees', path: '/employees', matches: (p) => p.startsWith('/employees') },
] satisfies ModulePage[];
