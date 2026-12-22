import type { ModulePage } from '@app/moduleRoutes';

export default [
  { id: 'profile', path: '/profile', matches: (p) => p === '/profile' },
  { id: 'password', path: '/profile/password', matches: (p) => p.startsWith('/profile/password') },
] satisfies ModulePage[];
