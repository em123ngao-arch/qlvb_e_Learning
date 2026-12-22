import React from 'react';
import { useTranslation } from '@i18n/translate';
import { formatGroupName } from '@lib/roleUtils';
import { Employee } from '@app-types/employee';
import { Button } from '@components/common/Button';
import { Badge } from '@components/common/Badge';

interface EmployeeDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  onEdit?: (employee: Employee) => void;
}

export const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  isOpen,
  onClose,
  employee,
  onEdit,
}) => {
  const { t, currentLang } = useTranslation();
  if (!isOpen || !employee) return null;

  const initials = (employee.ho_ten || 'NV')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const isWorking = employee.trang_thai === 'LAM_VIEC';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-elevated">
          <h2 className="text-lg font-bold text-main flex items-center gap-2">
            <i className="fa-solid fa-id-card text-primary" />
            {t('employees.detail.title')}
          </h2>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="flex items-center gap-4 p-4 bg-surface-elevated border border-border rounded-xl">
            <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-primary to-info text-white flex items-center justify-center text-lg font-bold shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl font-bold text-main truncate">{employee.ho_ten}</h3>
                <Badge variant={isWorking ? 'success' : 'danger'}>
                  {isWorking ? t('employees.status.working') : t('employees.status.resigned')}
                </Badge>
                <Badge variant={employee.is_public ? 'info' : 'warning'}>
                  {employee.is_public ? t('employees.fields.public') : t('employees.fields.internalOnly')}
                </Badge>
              </div>
              <p className="text-sm text-secondary truncate mt-0.5">@{employee.username} • {employee.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 bg-surface-elevated border border-border rounded-xl space-y-1">
              <span className="text-xs font-semibold text-muted uppercase">{t('employees.fields.unit')}</span>
              <p className="text-sm font-medium text-main">{employee.don_vi_ten || '—'}</p>
              {employee.khoi_ten && <p className="text-xs text-secondary">{t('employees.fields.region')}: {employee.khoi_ten}</p>}
            </div>

            <div className="p-3.5 bg-surface-elevated border border-border rounded-xl space-y-1">
              <span className="text-xs font-semibold text-muted uppercase">{t('employees.fields.position')}</span>
              <p className="text-sm font-medium text-main">{employee.chuc_vu_ten || '—'}</p>
              {employee.chuc_danh && <p className="text-xs text-secondary">{t('employees.fields.title')}: {employee.chuc_danh}</p>}
            </div>

            <div className="p-3.5 bg-surface-elevated border border-border rounded-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted uppercase">{t('employees.fields.birthday')}</span>
                {employee.is_birthday_masked && (
                  <span
                    className="inline-flex items-center gap-1 text-xs text-warning-text bg-warning-subtle px-2 py-0.5 rounded-full"
                    title={t('employees.hints.birthdayMaskedTooltip')}
                  >
                    <i className="fa-solid fa-lock text-xs" />
                    {t('employees.hints.masked')}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-main font-mono">{employee.ngay_sinh || '—'}</p>
            </div>

            <div className="p-3.5 bg-surface-elevated border border-border rounded-xl space-y-1">
              <span className="text-xs font-semibold text-muted uppercase">{t('employees.fields.phone')}</span>
              <p className="text-sm font-medium text-main font-mono">{employee.sdt || '—'}</p>
            </div>
          </div>

          {employee.assignments && employee.assignments.length > 0 && (
            <div className="p-4 bg-surface-elevated border border-border rounded-xl space-y-2.5">
              <span className="text-xs font-semibold text-muted uppercase block">
                {t('employees.fields.concurrentAssignments')} ({employee.assignments.length})
              </span>
              <div className="space-y-2">
                {employee.assignments.map((a, idx) => (
                  <div key={a.id || idx} className="p-3 bg-surface border border-border rounded-xl flex items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-semibold text-main">{a.don_vi_ten}</p>
                      {a.khoi_ten && <p className="text-xs text-secondary">{a.khoi_ten}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-main">{a.chuc_vu_ten}</p>
                      {a.chuc_danh && <p className="text-xs text-secondary">{a.chuc_danh}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 bg-surface-elevated border border-border rounded-xl space-y-2">
            <span className="text-xs font-semibold text-muted uppercase block">{t('employees.fields.groups')}</span>
            {employee.nhom_quyen && employee.nhom_quyen.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {employee.nhom_quyen.map((g) => (
                  <Badge key={g.id} variant="primary" size="sm">
                    <i className="fa-solid fa-shield-halved" />
                    {formatGroupName(g.name, currentLang)}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">
                {employee.has_sensitive_permission ? t('employees.detail.noGroups') : t('employees.hints.groupsHidden')}
              </p>
            )}
          </div>

          {employee.ghi_chu && (
            <div className="p-4 bg-surface-elevated border border-border rounded-xl space-y-1">
              <span className="text-xs font-semibold text-muted uppercase block">{t('employees.fields.notes')}</span>
              <p className="text-sm text-secondary whitespace-pre-line">{employee.ghi_chu}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-surface-elevated">
          <span className="text-xs text-muted">ID: #{employee.id}</span>
          <div className="flex items-center gap-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('employees.actions.close')}
            </Button>
            {onEdit && (
              <Button type="button" variant="primary" icon="fa-pen-to-square" onClick={() => onEdit(employee)}>
                {t('employees.actions.edit')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
