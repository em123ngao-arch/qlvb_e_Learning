import ProfilePage from './ProfilePage';
import PasswordChangePage from './PasswordChangePage';
import type { ModuleRoute } from '@app/moduleRoutes';

export default [
  { path: '/profile', Component: ProfilePage },
  { path: '/profile/password', Component: PasswordChangePage },
] satisfies ModuleRoute[];
