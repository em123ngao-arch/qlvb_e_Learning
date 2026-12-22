import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EmployeesPage from './EmployeesPage';

const mockApiGet = vi.fn();

vi.mock('@lib/permissions', () => ({
  usePermissions: () => ({
    loaded: true,
    isSuperuser: false,
    isSystemAdmin: false,
    can: (code: string) => code === 'view_list_cbnv',
  }),
}));

vi.mock('@lib/authService', () => ({
  authService: {
    getSession: () => ({ username: 'viewer', fullName: 'Viewer', role: 'staff', roleTitle: 'GV', token: 't' }),
  },
}));

vi.mock('@lib/apiClient', () => ({
  ApiError: class ApiError extends Error {},
  apiClient: {
    get: (...args: unknown[]) => mockApiGet(...args),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  downloadBlob: vi.fn(),
}));

describe('EmployeesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiGet.mockImplementation((url: string) => {
      if (url.startsWith('/api/accounts/employees/')) {
        return Promise.resolve({
          count: 1,
          next: null,
          previous: null,
          results: [
            {
              id: 10,
              username: 'gv_a',
              email: 'gva@itc.edu.vn',
              ho_ten: 'Nguyễn Giảng Viên',
              ngay_sinh: '15/05/----',
              ngay_sinh_iso: null,
              is_birthday_masked: true,
              don_vi_id: 1,
              don_vi_ten: 'Khoa CNTT',
              khoi_ten: 'KHỐI GIẢNG DẠY',
              chuc_vu_id: 1,
              chuc_vu_ten: 'Giảng viên',
              chuc_danh: 'GV Cơ hữu',
              sdt: '0912345678',
              trang_thai: 'LAM_VIEC',
              trang_thai_display: 'Đang làm việc',
              is_active: true,
              is_public: true,
              ghi_chu: '',
              nhom_quyen: [],
              has_sensitive_permission: false,
              assignments: [{ id: 1, don_vi_id: 2, don_vi_ten: 'Trung tâm E-Learning', chuc_vu_id: 1, chuc_vu_ten: 'Giảng viên' }],
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
        });
      }
      return Promise.resolve([]);
    });
  });

  it('displays employee row and masked birth year in detail modal', async () => {
    render(<EmployeesPage />);

    await waitFor(() => {
      expect(screen.getByText('Nguyễn Giảng Viên')).toBeInTheDocument();
      expect(screen.getByText(/\+1 kiêm nhiệm/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Nguyễn Giảng Viên'));
    await waitFor(() => {
      expect(screen.getByText('15/05/----')).toBeInTheDocument();
      expect(screen.getByText(/Đã che năm sinh/i)).toBeInTheDocument();
    });
  });
});
