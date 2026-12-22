import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { formatGroupName } from '@lib/roleUtils';
import { ApiError, apiClient } from '@lib/apiClient';
import { usePermissions } from '@lib/permissions';
import { Permission, Role } from '@app-types/authorization';
import { Button } from '@components/common/Button';
import { Badge } from '@components/common/Badge';
import { PermissionMatrix } from './components/PermissionMatrix';
import { RoleModal } from './components/RoleModal';
import { DeleteConfirmModal } from '../organizations/components/DeleteConfirmModal';

const ADMIN_ROLE_CODENAMES = new Set(['view_nhomquyen', 'add_nhomquyen', 'change_nhomquyen', 'delete_nhomquyen']);

export default function RolesPage() {
  const { t, currentLang } = useTranslation();
  const { can } = usePermissions();

  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const selectedRoleIdRef = useRef<number | null>(null);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<number>>(new Set());
  const [groupSearch, setGroupSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingPerms, setIsSavingPerms] = useState(false);
  const [toast, setToast] = useState<{ key: string; isError?: boolean } | null>(null);

  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);

  const [deletingRole, setDeletingRole] = useState<Role | null>(null);
  const [deleteErrorKey, setDeleteErrorKey] = useState<string | null>(null);
  const [isDeletingRole, setIsDeletingRole] = useState(false);

  const showToast = useCallback((key: string, isError = false) => {
    setToast({ key, isError });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const triggerReload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      apiClient.get<Role[]>('/api/roles/?all=true'),
      apiClient.get<Permission[]>('/api/permissions/'),
    ])
      .then(([rolesData, permsData]) => {
        if (ignore) return;
        const list = Array.isArray(rolesData) ? rolesData : [];
        setRoles(list);
        setPermissions(Array.isArray(permsData) ? permsData : []);
        if (list.length > 0) {
          const matched = list.find((r) => r.id === selectedRoleIdRef.current) || list[0];
          selectedRoleIdRef.current = matched.id;
          setSelectedRoleId(matched.id);
          setSelectedPermissionIds(new Set(matched.permission_ids || []));
        }
      })
      .catch(() => {
        if (!ignore) showToast('roles.messages.fetchError', true);
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey, showToast]);

  const activeRole = roles.find((r) => r.id === selectedRoleId) || null;
  const canChange = can('change_nhomquyen');
  const isAdminRole = activeRole?.ma_nhom_quyen === 'ADMIN';

  const lockedPermissionIds = !isAdminRole
    ? new Set(permissions.filter((p) => ADMIN_ROLE_CODENAMES.has(p.codename)).map((p) => p.id))
    : undefined;

  const handleSelectRole = (role: Role) => {
    selectedRoleIdRef.current = role.id;
    setSelectedRoleId(role.id);
    setSelectedPermissionIds(new Set(role.permission_ids || []));
  };

  const handleTogglePerm = (permId: number) => {
    setSelectedPermissionIds((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const handleSavePermissions = async () => {
    if (!activeRole) return;
    setIsSavingPerms(true);
    try {
      await apiClient.put(`/api/roles/${activeRole.id}/permissions/`, {
        permission_ids: Array.from(selectedPermissionIds),
      });
      showToast('roles.messages.savePermissionsSuccess');
      triggerReload();
    } catch (err: unknown) {
      const data = err instanceof ApiError ? err.data : {};
      const errList = data?.permission_ids;
      const errKey = Array.isArray(errList) ? String(errList[0]) : String(data?.detail || 'roles.messages.fetchError');
      showToast(errKey, true);
    } finally {
      setIsSavingPerms(false);
    }
  };

  const handleSaveRoleName = async (name: string) => {
    setIsSubmittingRole(true);
    try {
      if (editingRole) {
        await apiClient.put(`/api/roles/${editingRole.id}/`, { name });
        showToast('roles.messages.updateSuccess');
      } else {
        await apiClient.post('/api/roles/', { name });
        showToast('roles.messages.createSuccess');
      }
      triggerReload();
    } finally {
      setIsSubmittingRole(false);
    }
  };

  const handleConfirmDeleteRole = async () => {
    if (!deletingRole) return;
    setIsDeletingRole(true);
    try {
      await apiClient.delete(`/api/roles/${deletingRole.id}/`);
      setDeletingRole(null);
      setDeleteErrorKey(null);
      showToast('roles.messages.deleteSuccess');
      triggerReload();
    } catch (err: unknown) {
      const data = err instanceof ApiError ? err.data : {};
      setDeleteErrorKey(String(data?.detail || 'roles.messages.groupProtected'));
    } finally {
      setIsDeletingRole(false);
    }
  };

  const visibleRoles = roles.filter((r) => r.name.toLowerCase().includes(groupSearch.trim().toLowerCase()));

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div
          role="alert"
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[9999] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold ${
            toast.isError ? 'bg-danger text-white' : 'bg-success text-white'
          }`}
        >
          <i className={`fa-solid ${toast.isError ? 'fa-circle-xmark' : 'fa-circle-check'}`} />
          {t(toast.key)}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface p-6 rounded-2xl border border-border">
        <div>
          <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
            <i className="fa-solid fa-user-shield text-primary" />
            {t('roles.title')}
          </h1>
          <p className="text-sm text-secondary mt-1">{t('roles.desc')}</p>
        </div>
        {can('add_nhomquyen') && (
          <Button
            variant="primary"
            icon="fa-plus"
            onClick={() => {
              setEditingRole(null);
              setIsRoleModalOpen(true);
            }}
          >
            {t('roles.addBtn')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Role list */}
        <div className="lg:col-span-4 bg-surface border border-border rounded-2xl p-4 space-y-3 h-fit">
          <h2 className="text-base font-bold text-main px-1">{t('roles.groupsTitle')}</h2>
          <input
            type="text"
            value={groupSearch}
            onChange={(e) => setGroupSearch(e.target.value)}
            placeholder={t('roles.searchGroupPlaceholder')}
            className="w-full px-3.5 py-2 text-sm text-main"
          />

          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {isLoading ? (
              <div className="py-8 text-center text-secondary text-sm">{t('common.loading')}</div>
            ) : visibleRoles.length === 0 ? (
              <div className="py-8 text-center text-secondary text-sm">{t('roles.table.empty')}</div>
            ) : (
              visibleRoles.map((role) => {
                const active = role.id === selectedRoleId;
                const isStandard = Boolean(role.ma_nhom_quyen);
                return (
                  <div
                    key={role.id}
                    onClick={() => handleSelectRole(role)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      active ? 'border-primary bg-primary-subtle' : 'border-border bg-surface-elevated hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-main">{formatGroupName(role.name, currentLang)}</span>
                          {isStandard && <Badge variant="info" size="sm">{t('roles.standardTag')}</Badge>}
                        </div>
                        <div className="text-xs text-secondary mt-1 flex items-center gap-3">
                          <span>{t('roles.userCount', { count: role.user_count })}</span>
                          <span>{t('roles.permCount', { count: role.permission_count })}</span>
                        </div>
                      </div>
                      {!isStandard && (
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          {can('change_nhomquyen') && (
                            <button
                              type="button"
                              title={t('roles.actions.edit')}
                              onClick={() => {
                                setEditingRole(role);
                                setIsRoleModalOpen(true);
                              }}
                              className="p-1 text-secondary hover:text-primary cursor-pointer"
                            >
                              <i className="fa-solid fa-pen-to-square text-xs" />
                            </button>
                          )}
                          {can('delete_nhomquyen') && (
                            <button
                              type="button"
                              title={t('roles.actions.delete')}
                              onClick={() => {
                                setDeleteErrorKey(null);
                                setDeletingRole(role);
                              }}
                              className="p-1 text-secondary hover:text-danger cursor-pointer"
                            >
                              <i className="fa-solid fa-trash-can text-xs" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Matrix */}
        <div className="lg:col-span-8 bg-surface border border-border rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <h2 className="text-lg font-bold text-main">
              {activeRole ? t('roles.matrixTitle', { name: formatGroupName(activeRole.name, currentLang) }) : t('roles.title')}
            </h2>
            {canChange && activeRole && (
              <Button variant="primary" icon="fa-floppy-disk" isLoading={isSavingPerms} onClick={handleSavePermissions}>
                {t('roles.savePermissions')}
              </Button>
            )}
          </div>

          {activeRole && (
            <PermissionMatrix
              permissions={permissions}
              selectedIds={selectedPermissionIds}
              onToggle={handleTogglePerm}
              readOnly={!canChange}
              lockedIds={lockedPermissionIds}
              lockedHintKey="roles.messages.roleManagementAdminOnlyHint"
            />
          )}
        </div>
      </div>

      <RoleModal
        key={`${editingRole?.id ?? 'new-role'}-${isRoleModalOpen ? 'open' : 'closed'}`}
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        onSubmit={handleSaveRoleName}
        initialData={editingRole}
        isLoading={isSubmittingRole}
      />

      <DeleteConfirmModal
        isOpen={!!deletingRole}
        onClose={() => {
          setDeletingRole(null);
          setDeleteErrorKey(null);
        }}
        onConfirm={handleConfirmDeleteRole}
        titleKey="roles.deleteConfirmTitle"
        descKey="roles.deleteConfirmDesc"
        name={deletingRole?.name}
        errorKey={deleteErrorKey}
        isLoading={isDeletingRole}
      />
    </div>
  );
}
