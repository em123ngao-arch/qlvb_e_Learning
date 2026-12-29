import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationStreams from './NotificationStreams';

const mockUsePermissions = vi.fn();
const mockApiGet = vi.fn();

vi.mock('@lib/permissions', () => ({
  usePermissions: () => mockUsePermissions(),
}));

vi.mock('@lib/apiClient', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockApiGet(...args),
  },
}));

describe('NotificationStreams', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockUsePermissions.mockReturnValue({
      loaded: true,
      isSuperuser: true,
      isSystemAdmin: true,
      can: () => true,
    });
    mockApiGet.mockImplementation((url: string) => {
      if (url.includes('/api/courses/')) {
        return Promise.resolve({
          count: 1,
          results: [
            {
              id: 10,
              ma_khoa_hoc: 'PY-201',
              ten: 'Django REST Nâng Cao',
              giang_vien_ten: 'Trần Thị Lan Anh',
              don_vi_ten: 'Khoa CNTT',
              trang_thai: 'DANG_MO',
              updated_at: '2026-12-29T00:00:00Z',
            },
          ],
        });
      }
      return Promise.resolve({
        recentEmployees: [
          {
            id: 2,
            ho_ten: 'Lê Hoàng Minh',
            chuc_vu_ten: 'Học viên',
            don_vi_ten: 'Trung tâm E-Learning',
            created_at: '2026-12-29T00:00:00Z',
          },
        ],
      });
    });
  });

  it('displays unread count, switches tabs, and marks notifications as read', async () => {
    render(
      <MemoryRouter>
        <NotificationStreams />
      </MemoryRouter>
    );

    const bellBtn = await screen.findByRole('button', { name: /Thông báo hệ thống/i });
    await waitFor(() => {
      expect(bellBtn).toHaveTextContent('2');
    });

    fireEvent.click(bellBtn);
    expect(screen.getByText('Django REST Nâng Cao')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Nhân sự mới/i }));
    expect(screen.getByText('Lê Hoàng Minh')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Đánh dấu đã đọc/i }));
    await waitFor(() => {
      expect(bellBtn).not.toHaveTextContent('2');
    });
  });
});
