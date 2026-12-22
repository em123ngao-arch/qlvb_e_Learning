import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import PositionsPage from './PositionsPage';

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
    delete: vi.fn(),
  },
  downloadBlob: vi.fn(),
}));

describe('PositionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiGet.mockResolvedValue({
      count: 2,
      next: null,
      previous: null,
      results: [
        { id: 1, display_order: 1, name: 'Trưởng khoa', is_public: true, note: 'Quản lý khoa' },
        { id: 2, display_order: 2, name: 'Trợ lý nội bộ', is_public: false, note: '' },
      ],
    });
  });

  it('renders positions table and hides admin buttons when viewer only', async () => {
    mockUsePermissions.mockReturnValue({
      loaded: true,
      isSuperuser: false,
      isSystemAdmin: false,
      can: (code: string) => code === 'view_chucvu',
    });

    render(<PositionsPage />);

    await waitFor(() => {
      expect(screen.getByText('Trưởng khoa')).toBeInTheDocument();
      expect(screen.getByText('Trợ lý nội bộ')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /Thêm Chức Vụ/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Import Excel/i })).not.toBeInTheDocument();
  });
});
