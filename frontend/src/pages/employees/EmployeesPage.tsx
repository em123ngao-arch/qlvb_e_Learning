import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { apiClient, downloadBlob } from '@lib/apiClient';
import { usePermissions } from '@lib/permissions';
import { authService } from '@lib/authService';
import { formatGroupName } from '@lib/roleUtils';
import {
  Employee,
  EmployeeCreatePayload,
  EmployeeUpdatePayload,
  GroupSimple,
  Position,
} from '@app-types/employee';
import { PaginatedResponse, Unit } from '@app-types/organization';
import { Button } from '@components/common/Button';
import { Badge } from '@components/common/Badge';
import { Select } from '@components/common/Select';
import { EmployeeModal } from './components/EmployeeModal';
import { EmployeeDetailModal } from './components/EmployeeDetailModal';
import { EmployeeImportModal } from './components/EmployeeImportModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';

const PAGE_SIZE = 10;

export default function EmployeesPage() {
  const { t, currentLang } = useTranslation();
  const { can, isSuperuser, isSystemAdmin } = usePermissions();
  const currentSession = authService.getSession();
  const showGroupsColumn = can('view_full_cbnv');

  const canEditEmployee = (employee: Employee) =>
    isSystemAdmin ||
    (can('change_self_cbnv') && Boolean(currentSession?.username && currentSession.username === employee.username));

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const [units, setUnits] = useState<Unit[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [groups, setGroups] = useState<GroupSimple[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedPositionId, setSelectedPositionId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);

  const showToast = useCallback((text: string, isError = false) => {
    setToastMessage({ text, isError });
    setTimeout(() => setToastMessage(null), 4000);
  }, []);

  useEffect(() => {
    apiClient.get<Unit[]>('/api/organizations/units/?all=true').then((r) => Array.isArray(r) && setUnits(r)).catch(() => {});
    apiClient.get<Position[]>('/api/positions/?all=true').then((r) => Array.isArray(r) && setPositions(r)).catch(() => {});
    apiClient.get<GroupSimple[]>('/api/accounts/groups/').then((r) => Array.isArray(r) && setGroups(r)).catch(() => {});
  }, []);

  const refreshList = useCallback(() => {
    setIsLoading(true);
    setReloadKey((p) => p + 1);
  }, []);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams({ page: String(currentPage) });
    if (searchQuery.trim()) params.append('search', searchQuery.trim());
    if (selectedUnitId) params.append('don_vi_id', selectedUnitId);
    if (selectedPositionId) params.append('chuc_vu_id', selectedPositionId);
    if (selectedStatus) params.append('trang_thai', selectedStatus);

    apiClient.get<PaginatedResponse<Employee>>(`/api/accounts/employees/?${params.toString()}`)
      .then((res) => {
        if (!ignore) {
          setEmployees(res.results || []);
          setTotalCount(res.count || 0);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          showToast(t('employees.messages.fetchError'), true);
          setIsLoading(false);
        }
      });
    return () => { ignore = true; };
  }, [currentPage, searchQuery, selectedUnitId, selectedPositionId, selectedStatus, reloadKey, showToast, t]);

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('search', searchQuery.trim());
      if (selectedUnitId) params.append('don_vi_id', selectedUnitId);
      if (selectedPositionId) params.append('chuc_vu_id', selectedPositionId);
      if (selectedStatus) params.append('trang_thai', selectedStatus);
      const q = params.toString() ? `?${params.toString()}` : '';
      await downloadBlob(`/api/accounts/employees/export/${q}`, 'danh_sach_cbnv.xlsx');
      showToast(t('employees.messages.exportSuccess'));
    } catch {
      showToast(t('employees.messages.exportError'), true);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSubmitEmployee = async (
    payload: EmployeeCreatePayload | EmployeeUpdatePayload
  ): Promise<{ temporary_password?: string | null } | void> => {
    setIsSubmitting(true);
    try {
      if (editingEmployee) {
        await apiClient.patch(`/api/accounts/employees/${editingEmployee.id}/`, payload);
        showToast(t('employees.messages.updateSuccess'));
        setIsEmployeeModalOpen(false);
        setEditingEmployee(null);
        refreshList();
      } else {
        const res = await apiClient.post<Employee>('/api/accounts/employees/', payload);
        showToast(t('employees.messages.createSuccess'));
        refreshList();
        if (res.temporary_password) return { temporary_password: res.temporary_password };
        setIsEmployeeModalOpen(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (password: string) => {
    if (!deletingEmployee) return;
    setIsDeleting(true);
    setDeleteErrorMessage(null);
    try {
      await apiClient.delete(`/api/accounts/employees/${deletingEmployee.id}/`, {
        body: JSON.stringify({ password }),
      });
      showToast(t('employees.messages.deleteSuccess'));
      setDeletingEmployee(null);
      refreshList();
    } catch (err: unknown) {
      const detail = err && typeof err === 'object' && 'data' in err ? (err as { data?: { detail?: string } }).data?.detail : undefined;
      setDeleteErrorMessage(detail ? t(detail) : t('employees.messages.deleteError'));
    } finally {
      setIsDeleting(false);
    }
  };

  const isFiltered = Boolean(searchQuery || selectedUnitId || selectedPositionId || selectedStatus);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const colSpan = showGroupsColumn ? 8 : 7;

  return (
    <div className="space-y-6 animate-fade-in">
      {toastMessage && (
        <div
          role="alert"
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[9999] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold ${
            toastMessage.isError ? 'bg-danger text-white' : 'bg-success text-white'
          }`}
        >
          <i className={`fa-solid ${toastMessage.isError ? 'fa-circle-exclamation' : 'fa-circle-check'}`} />
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-surface p-6 rounded-2xl border border-border">
        <div>
          <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
            <i className="fa-solid fa-users text-primary" />
            {t('employees.title')}
          </h1>
          <p className="text-sm text-secondary mt-1">{t('employees.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {can('export_cbnv') && (
            <Button variant="secondary" icon="fa-file-excel" isLoading={isExporting} onClick={handleExportExcel}>
              {t('employees.actions.exportExcel')}
            </Button>
          )}
          {isSystemAdmin && can('import_cbnv') && (
            <Button variant="secondary" icon="fa-file-import" onClick={() => setIsImportModalOpen(true)}>
              {t('employees.actions.importExcel')}
            </Button>
          )}
          {isSystemAdmin && can('add_cbnv') && (
            <Button
              variant="primary"
              icon="fa-user-plus"
              onClick={() => {
                setEditingEmployee(null);
                setIsEmployeeModalOpen(true);
              }}
            >
              {t('employees.actions.addEmployee')}
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-surface border border-border rounded-2xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={t('employees.placeholders.search')}
              className="w-full pl-9 pr-3.5 py-2 text-sm text-main"
            />
          </div>

          <Select
            value={selectedUnitId}
            onChange={(val) => {
              setSelectedUnitId(val);
              setCurrentPage(1);
            }}
            placeholder={t('employees.filters.allUnits')}
            leftIcon="fa-building"
            clearable
            searchable
            options={[
              { value: '', label: t('employees.filters.allUnits') },
              ...units.map((u) => ({ value: String(u.id), label: u.ten, group: u.khoi_ten })),
            ]}
          />

          <Select
            value={selectedPositionId}
            onChange={(val) => {
              setSelectedPositionId(val);
              setCurrentPage(1);
            }}
            placeholder={t('employees.filters.allPositions')}
            leftIcon="fa-id-badge"
            clearable
            options={[
              { value: '', label: t('employees.filters.allPositions') },
              ...positions.map((p) => ({ value: String(p.id), label: p.name })),
            ]}
          />

          <Select
            value={selectedStatus}
            onChange={(val) => {
              setSelectedStatus(val);
              setCurrentPage(1);
            }}
            placeholder={t('employees.filters.allStatuses')}
            leftIcon="fa-circle-dot"
            clearable
            options={[
              { value: '', label: t('employees.filters.allStatuses') },
              { value: 'LAM_VIEC', label: t('employees.status.working') },
              { value: 'NGHI_VIEC', label: t('employees.status.resigned') },
            ]}
          />
        </div>

        {isFiltered && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-secondary">{t('employees.filters.filteringNotice', { count: totalCount })}</span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedUnitId('');
                setSelectedPositionId('');
                setSelectedStatus('');
                setCurrentPage(1);
              }}
              className="text-xs text-primary hover:underline font-medium cursor-pointer"
            >
              {t('employees.filters.reset')}
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-surface border border-border rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-surface-elevated text-secondary font-bold border-b border-border text-xs uppercase">
              <tr>
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">{t('employees.table.employee')}</th>
                <th className="py-3 px-4">{t('employees.table.unit')}</th>
                <th className="py-3 px-4">{t('employees.table.position')}</th>
                {showGroupsColumn && <th className="py-3 px-4">{t('employees.table.groups')}</th>}
                <th className="py-3 px-4">{t('employees.table.phone')}</th>
                <th className="py-3 px-4 text-center">{t('employees.table.status')}</th>
                <th className="py-3 px-4 text-right">{t('employees.table.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={colSpan} className="py-12 text-center text-muted">
                    <i className="fa-solid fa-spinner fa-spin text-primary mr-2" />
                    {t('employees.messages.loading')}
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="py-12 text-center text-muted">
                    <p className="font-semibold text-main">{t('employees.messages.noData')}</p>
                    <p className="text-xs mt-1">{t('employees.messages.noDataHelp')}</p>
                  </td>
                </tr>
              ) : (
                employees.map((emp, idx) => {
                  const initials = (emp.ho_ten || 'NV')
                    .split(' ')
                    .filter(Boolean)
                    .slice(-2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase();
                  const isWorking = emp.trang_thai === 'LAM_VIEC';
                  const rowNumber = (currentPage - 1) * PAGE_SIZE + idx + 1;
                  const concurrentCount = (emp.assignments ?? []).length;

                  return (
                    <tr
                      key={emp.id}
                      className={`hover:bg-surface-hover transition-colors ${
                        !isWorking ? 'bg-danger-subtle/20' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center text-xs text-muted font-mono">{rowNumber}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary to-info text-white flex items-center justify-center text-xs font-bold shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                setDetailEmployee(emp);
                                setIsDetailModalOpen(true);
                              }}
                              className="font-semibold text-main hover:text-primary text-left cursor-pointer"
                            >
                              {emp.ho_ten}
                            </button>
                            <p className="text-xs text-secondary truncate">@{emp.username} • {emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-main font-medium">{emp.don_vi_ten}</div>
                        {concurrentCount > 0 && (
                          <Badge variant="info" size="sm" className="mt-1">
                            {t('employees.table.concurrentBadge', { count: concurrentCount })}
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-main font-medium">{emp.chuc_vu_ten}</div>
                        {emp.chuc_danh && <div className="text-xs text-secondary">{emp.chuc_danh}</div>}
                      </td>
                      {showGroupsColumn && (
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {(emp.nhom_quyen || []).map((g) => (
                              <Badge key={g.id} variant="primary" size="sm">
                                {formatGroupName(g.name, currentLang)}
                              </Badge>
                            ))}
                          </div>
                        </td>
                      )}
                      <td className="py-3.5 px-4 font-mono text-xs text-secondary">{emp.sdt || '—'}</td>
                      <td className="py-3.5 px-4 text-center">
                        <Badge variant={isWorking ? 'success' : 'danger'} size="sm">
                          {isWorking ? t('employees.status.working') : t('employees.status.resigned')}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title={t('employees.actions.view')}
                            onClick={() => {
                              setDetailEmployee(emp);
                              setIsDetailModalOpen(true);
                            }}
                            className="p-1.5 text-secondary hover:text-primary cursor-pointer"
                          >
                            <i className="fa-solid fa-eye" />
                          </button>
                          {canEditEmployee(emp) && (
                            <button
                              type="button"
                              title={t('employees.actions.edit')}
                              onClick={() => {
                                setEditingEmployee(emp);
                                setIsEmployeeModalOpen(true);
                              }}
                              className="p-1.5 text-secondary hover:text-primary cursor-pointer"
                            >
                              <i className="fa-solid fa-pen-to-square" />
                            </button>
                          )}
                          {isSuperuser && (
                            <button
                              type="button"
                              title={t('employees.actions.delete')}
                              onClick={() => {
                                setDeleteErrorMessage(null);
                                setDeletingEmployee(emp);
                              }}
                              className="p-1.5 text-secondary hover:text-danger cursor-pointer"
                            >
                              <i className="fa-solid fa-trash-can" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-6 py-3.5 border-t border-border bg-surface-elevated text-xs text-secondary">
          <span>
            {t('employees.pagination.showing', {
              from: employees.length > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0,
              to: Math.min(currentPage * PAGE_SIZE, totalCount),
              total: totalCount,
            })}
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
              <i className="fa-solid fa-chevron-left" />
            </Button>
            <span className="px-2 font-semibold text-main">{currentPage} / {totalPages}</span>
            <Button size="sm" variant="secondary" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
              <i className="fa-solid fa-chevron-right" />
            </Button>
          </div>
        </div>
      </div>

      <EmployeeModal
        key={editingEmployee?.id ?? (isEmployeeModalOpen ? 'open-new-emp' : 'closed-emp')}
        isOpen={isEmployeeModalOpen}
        onClose={() => {
          setIsEmployeeModalOpen(false);
          setEditingEmployee(null);
        }}
        onSubmit={handleSubmitEmployee}
        initialData={editingEmployee}
        units={units}
        positions={positions}
        groups={groups}
        isLoading={isSubmitting}
        isAdmin={isSystemAdmin}
        onChangePassword={async (employeeId, newPassword, confirmPassword, reasonCode, reasonDetail) => {
          await apiClient.post(`/api/accounts/employees/${employeeId}/change-password/`, {
            new_password: newPassword,
            confirm_password: confirmPassword,
            reason_code: reasonCode,
            reason_detail: reasonDetail,
          });
          showToast(t('employees.messages.passwordChangeSuccess'));
        }}
      />

      <EmployeeDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setDetailEmployee(null);
        }}
        employee={detailEmployee}
        onEdit={
          detailEmployee && canEditEmployee(detailEmployee)
            ? (emp) => {
                setIsDetailModalOpen(false);
                setDetailEmployee(null);
                setEditingEmployee(emp);
                setIsEmployeeModalOpen(true);
              }
            : undefined
        }
      />

      <EmployeeImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={(count) => {
          showToast(t('employees.messages.importSuccess', { count }));
          refreshList();
        }}
      />

      <DeleteConfirmModal
        key={deletingEmployee?.id ?? 'del-closed'}
        isOpen={Boolean(deletingEmployee)}
        onClose={() => {
          setDeletingEmployee(null);
          setDeleteErrorMessage(null);
        }}
        onConfirm={handleConfirmDelete}
        name={deletingEmployee?.ho_ten || ''}
        isLoading={isDeleting}
        errorMessage={deleteErrorMessage}
      />
    </div>
  );
}
