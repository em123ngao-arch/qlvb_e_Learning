import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CoursesPage from './CoursesPage';

const mockUsePermissions = vi.fn();
const mockApiGet = vi.fn();

vi.mock('@lib/permissions', () => ({
  usePermissions: () => mockUsePermissions(),
}));

vi.mock('@lib/apiClient', () => ({
  ApiError: class ApiError extends Error {},
  apiClient: {
    get: (...args: unknown[]) => mockApiGet(...args),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const sampleOptions = {
  categories: [{ id: 1, ten: 'Lập trình Web', thu_tu_hien_thi: 1 }],
  units: [{ id: 1, ten: 'Khoa CNTT' }],
  instructors: [{ id: 2, ho_ten: 'Trần Thị Lan Anh', username: 'giangvien_demo', don_vi_id: 1, don_vi_ten: 'Khoa CNTT' }],
};

describe('CoursesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hides management buttons for HV (viewer only)', async () => {
    mockUsePermissions.mockReturnValue({
      loaded: true,
      isSuperuser: false,
      isSystemAdmin: false,
      can: (code: string) => code === 'view_course',
    });
    mockApiGet.mockImplementation((url: string) => {
      if (url.includes('/options/')) return Promise.resolve(sampleOptions);
      return Promise.resolve({
        count: 1,
        next: null,
        previous: null,
        results: [
          {
            id: 1,
            ma_khoa_hoc: 'PY-201',
            ten: 'Django REST Nâng Cao',
            mo_ta: 'Khóa học mẫu',
            danh_muc: 1,
            danh_muc_ten: 'Lập trình Web',
            don_vi: 1,
            don_vi_ten: 'Khoa CNTT',
            giang_vien: 2,
            giang_vien_ten: 'Trần Thị Lan Anh',
            giang_vien_username: 'giangvien_demo',
            nguoi_tao: 1,
            nguoi_tao_ten: 'Admin',
            trang_thai: 'DANG_MO',
            anh_bia_url: '',
            can_edit: false,
            can_delete: false,
            can_change_status: false,
            created_at: '2026-12-29T00:00:00Z',
            updated_at: '2026-12-29T00:00:00Z',
          },
        ],
      });
    });

    render(
      <MemoryRouter>
        <CoursesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Django REST Nâng Cao')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /Tạo Khóa Học/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Quản Lý Danh Mục/i })).not.toBeInTheDocument();
    expect(screen.queryByTitle(/Chỉnh sửa/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/Xóa/i)).not.toBeInTheDocument();
  });

  it('shows create button and edit button only on owned courses for GV', async () => {
    mockUsePermissions.mockReturnValue({
      loaded: true,
      isSuperuser: false,
      isSystemAdmin: false,
      can: (code: string) => ['view_course', 'add_course', 'change_course'].includes(code),
    });
    mockApiGet.mockImplementation((url: string) => {
      if (url.includes('/options/')) return Promise.resolve(sampleOptions);
      return Promise.resolve({
        count: 2,
        next: null,
        previous: null,
        results: [
          {
            id: 1,
            ma_khoa_hoc: 'PY-201',
            ten: 'Khóa của GV',
            mo_ta: '',
            danh_muc: 1,
            danh_muc_ten: 'Lập trình Web',
            don_vi: 1,
            don_vi_ten: 'Khoa CNTT',
            giang_vien: 2,
            giang_vien_ten: 'Trần Thị Lan Anh',
            giang_vien_username: 'giangvien_demo',
            nguoi_tao: 2,
            nguoi_tao_ten: 'Trần Thị Lan Anh',
            trang_thai: 'NHAP',
            anh_bia_url: '',
            can_edit: true,
            can_delete: false,
            can_change_status: false,
            created_at: '2026-12-29T00:00:00Z',
            updated_at: '2026-12-29T00:00:00Z',
          },
          {
            id: 2,
            ma_khoa_hoc: 'SEC-101',
            ten: 'Khóa của Admin',
            mo_ta: '',
            danh_muc: 1,
            danh_muc_ten: 'Lập trình Web',
            don_vi: 1,
            don_vi_ten: 'Khoa CNTT',
            giang_vien: 1,
            giang_vien_ten: 'Admin',
            giang_vien_username: 'admin',
            nguoi_tao: 1,
            nguoi_tao_ten: 'Admin',
            trang_thai: 'DANG_MO',
            anh_bia_url: '',
            can_edit: false,
            can_delete: false,
            can_change_status: false,
            created_at: '2026-12-29T00:00:00Z',
            updated_at: '2026-12-29T00:00:00Z',
          },
        ],
      });
    });

    render(
      <MemoryRouter>
        <CoursesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Khóa của GV')).toBeInTheDocument();
      expect(screen.getByText('Khóa của Admin')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Tạo Khóa Học/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Quản Lý Danh Mục/i })).not.toBeInTheDocument();
    expect(screen.getAllByTitle(/Chỉnh sửa/i)).toHaveLength(1);
    expect(screen.queryByTitle(/Xóa/i)).not.toBeInTheDocument();
  });

  it('shows category manager, status toggle and delete for ADMIN', async () => {
    mockUsePermissions.mockReturnValue({
      loaded: true,
      isSuperuser: true,
      isSystemAdmin: true,
      can: () => true,
    });
    mockApiGet.mockImplementation((url: string) => {
      if (url.includes('/options/')) return Promise.resolve(sampleOptions);
      return Promise.resolve({
        count: 1,
        next: null,
        previous: null,
        results: [
          {
            id: 1,
            ma_khoa_hoc: 'DB-301',
            ten: 'PostgreSQL Nháp',
            mo_ta: '',
            danh_muc: 1,
            danh_muc_ten: 'Lập trình Web',
            don_vi: 1,
            don_vi_ten: 'Khoa CNTT',
            giang_vien: 2,
            giang_vien_ten: 'Trần Thị Lan Anh',
            giang_vien_username: 'giangvien_demo',
            nguoi_tao: 2,
            nguoi_tao_ten: 'Trần Thị Lan Anh',
            trang_thai: 'NHAP',
            anh_bia_url: '',
            can_edit: true,
            can_delete: true,
            can_change_status: true,
            created_at: '2026-12-29T00:00:00Z',
            updated_at: '2026-12-29T00:00:00Z',
          },
        ],
      });
    });

    render(
      <MemoryRouter>
        <CoursesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('PostgreSQL Nháp')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Quản Lý Danh Mục/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tạo Khóa Học/i })).toBeInTheDocument();
    expect(screen.getByTitle(/Mở khóa học/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Xóa/i)).toBeInTheDocument();
  });
});
