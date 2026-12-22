import { MainModule } from '@app-types/navigation';

export const MAIN_MODULES: MainModule[] = [
  {
    id: 'dashboard',
    label: 'Trang Chủ',
    shortLabel: 'Trang Chủ',
    icon: 'fa-gauge-high',
    teamTag: 'Tổng quan',
    defaultPage: 'dashboard',
    subItems: [
      {
        id: 'dashboard',
        label: 'Trang Chủ',
        icon: 'fa-chart-pie',
        description: 'Tổng quan hệ thống E-Learning & nhân sự',
      },
    ],
  },
  {
    id: 'system',
    label: 'Tổ Chức & Nhân Sự',
    shortLabel: 'Nhân Sự',
    icon: 'fa-building-columns',
    teamTag: 'Nền tảng',
    defaultPage: 'organizations',
    subItems: [
      {
        id: 'organizations',
        label: 'Đơn Vị & Phòng Ban',
        icon: 'fa-sitemap',
        description: 'Cơ cấu Khối / Khu vực và Đơn vị trực thuộc',
      },
      {
        id: 'positions',
        label: 'Danh Mục Chức Vụ',
        icon: 'fa-id-badge',
        description: 'Quản lý chức vụ và thứ tự ưu tiên',
      },
      {
        id: 'employees',
        label: 'Hồ Sơ Cán Bộ NV',
        icon: 'fa-users',
        description: 'Danh sách và thông tin nhân sự toàn hệ thống',
      },
      {
        id: 'roles',
        label: 'Phân Quyền & Vai Trò',
        icon: 'fa-user-shield',
        description: 'Ma trận nhóm quyền và phân quyền người dùng',
      },
    ],
  },
  {
    id: 'elearning',
    label: 'Đào Tạo E-Learning',
    shortLabel: 'Khóa Học',
    icon: 'fa-graduation-cap',
    teamTag: 'Giai đoạn 2',
    defaultPage: 'courses',
    subItems: [
      {
        id: 'courses',
        label: 'Khóa Học & Bài Giảng',
        icon: 'fa-book-open',
        description: 'Quản lý khóa học, video, PDF và slide bài giảng',
      },
    ],
  },
];
