import CourseDetailPage from './CourseDetailPage';
import CoursesPage from './CoursesPage';
import type { ModuleRoute } from '@app/moduleRoutes';

export default [
  { path: '/courses', Component: CoursesPage },
  { path: '/courses/:id', Component: CourseDetailPage },
] satisfies ModuleRoute[];
