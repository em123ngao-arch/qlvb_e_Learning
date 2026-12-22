import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { formatGroupName } from '@lib/roleUtils';
import { ApiError } from '@lib/apiClient';
import {
  Employee,
  EmployeeCreatePayload,
  EmployeeStatus,
  EmployeeUpdatePayload,
  GroupSimple,
  Position,
} from '@app-types/employee';
import { Unit } from '@app-types/organization';
import { Button } from '@components/common/Button';
import { Select } from '@components/common/Select';

interface EmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: EmployeeCreatePayload | EmployeeUpdatePayload) => Promise<{ temporary_password?: string | null } | void>;
  initialData?: Employee | null;
  units: Unit[];
  positions: Position[];
  groups: GroupSimple[];
  isLoading?: boolean;
  isAdmin?: boolean;
  onChangePassword?: (
    employeeId: number,
    newPassword: string,
    confirmPassword: string,
    reasonCode: string,
    reasonDetail?: string
  ) => Promise<void>;
}

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  units,
  positions,
  groups,
  isLoading = false,
  isAdmin = false,
  onChangePassword,
}) => {
  const { t, currentLang } = useTranslation();
  const isEdit = Boolean(initialData);
  const isSelfEditOnly = Boolean(initialData && !isAdmin);

  const [hoTen, setHoTen] = useState(initialData?.ho_ten ?? '');
  const [username, setUsername] = useState(initialData?.username ?? '');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState(initialData?.email ?? '');
  const [sdt, setSdt] = useState(initialData?.sdt ?? '');
  const [ngaySinh, setNgaySinh] = useState(initialData?.ngay_sinh_iso ?? '');
  const [donViId, setDonViId] = useState(initialData?.don_vi_id ? String(initialData.don_vi_id) : (units[0] ? String(units[0].id) : ''));
  const [chucVuId, setChucVuId] = useState(initialData?.chuc_vu_id ? String(initialData.chuc_vu_id) : (positions[0] ? String(positions[0].id) : ''));
  const [chucDanh, setChucDanh] = useState(initialData?.chuc_danh ?? '');
  const [trangThai, setTrangThai] = useState<EmployeeStatus>(initialData?.trang_thai ?? 'LAM_VIEC');
  const [isPublic, setIsPublic] = useState(initialData?.is_public ?? true);
  const [ghiChu, setGhiChu] = useState(initialData?.ghi_chu ?? '');
  const [selectedGroupIds, setSelectedGroupIds] = useState<number[]>(
    () => initialData?.nhom_quyen?.map((g) => g.id) ?? []
  );
  const [assignments, setAssignments] = useState<Array<{ don_vi_id: string; chuc_vu_id: string; chuc_danh: string }>>(
    () =>
      (initialData?.assignments ?? []).map((a) => ({
        don_vi_id: String(a.don_vi_id),
        chuc_vu_id: String(a.chuc_vu_id),
        chuc_danh: a.chuc_danh || '',
      }))
  );

  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Admin reset password sub-form
  const [showPwdReset, setShowPwdReset] = useState(false);
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [reasonCode, setReasonCode] = useState('FORGOT_PASSWORD');
  const [reasonDetail, setReasonDetail] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [isResettingPwd, setIsResettingPwd] = useState(false);

  if (!isOpen) return null;

  const toggleGroup = (gid: number) => {
    setSelectedGroupIds((prev) => (prev.includes(gid) ? prev.filter((id) => id !== gid) : [...prev, gid]));
  };

  const addAssignment = () => {
    setAssignments((prev) => [
      ...prev,
      { don_vi_id: units[0] ? String(units[0].id) : '', chuc_vu_id: positions[0] ? String(positions[0].id) : '', chuc_danh: '' },
    ]);
  };

  const extractApiError = (err: unknown): string => {
    if (err instanceof ApiError) {
      const data = err.data || {};
      if (typeof data.detail === 'string') return t(data.detail);
      if (typeof data.error === 'string') return t(data.error);
      for (const value of Object.values(data)) {
        if (Array.isArray(value) && typeof value[0] === 'string') return t(value[0]);
        if (typeof value === 'string') return t(value);
      }
    }
    return t('employees.messages.invalidDataFormat');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      if (isSelfEditOnly) {
        const selfPayload: EmployeeUpdatePayload = {
          email: email.trim(),
          sdt: sdt.trim(),
          ...(ngaySinh ? { ngay_sinh: ngaySinh } : {}),
        };
        await onSubmit(selfPayload);
        onClose();
        return;
      }

      const cleanAssignments = assignments
        .filter((a) => a.don_vi_id && a.chuc_vu_id)
        .map((a) => ({
          don_vi_id: Number(a.don_vi_id),
          chuc_vu_id: Number(a.chuc_vu_id),
          chuc_danh: a.chuc_danh.trim(),
        }));

      if (isEdit) {
        const payload: EmployeeUpdatePayload = {
          username: username.trim(),
          ho_ten: hoTen.trim(),
          email: email.trim(),
          sdt: sdt.trim(),
          ...(ngaySinh ? { ngay_sinh: ngaySinh } : {}),
          don_vi_id: donViId ? Number(donViId) : null,
          chuc_vu_id: chucVuId ? Number(chucVuId) : null,
          chuc_danh: chucDanh.trim(),
          nhom_quyen_ids: selectedGroupIds,
          trang_thai: trangThai,
          is_public: isPublic,
          ghi_chu: ghiChu.trim(),
          assignments: cleanAssignments,
        };
        await onSubmit(payload);
        onClose();
      } else {
        const payload: EmployeeCreatePayload = {
          ho_ten: hoTen.trim(),
          email: email.trim(),
          username: username.trim() || undefined,
          password: password.trim() || undefined,
          ngay_sinh: ngaySinh,
          don_vi_id: donViId ? Number(donViId) : null,
          chuc_vu_id: chucVuId ? Number(chucVuId) : null,
          chuc_danh: chucDanh.trim(),
          sdt: sdt.trim(),
          nhom_quyen_ids: selectedGroupIds,
          trang_thai: trangThai,
          is_public: isPublic,
          ghi_chu: ghiChu.trim(),
          assignments: cleanAssignments,
        };
        const res = await onSubmit(payload);
        if (res && res.temporary_password) {
          setTempPassword(res.temporary_password);
        } else {
          onClose();
        }
      }
    } catch (err) {
      setErrorMsg(extractApiError(err));
    }
  };

  const handleResetPasswordSubmit = async () => {
    if (!initialData || !onChangePassword) return;
    setPwdError(null);
    if (!newPwd || !confirmPwd) {
      setPwdError(t('employees.validation.passwordRequired'));
      return;
    }
    setIsResettingPwd(true);
    try {
      await onChangePassword(initialData.id, newPwd, confirmPwd, reasonCode, reasonDetail.trim() || undefined);
      setShowPwdReset(false);
      setNewPwd('');
      setConfirmPwd('');
      setReasonDetail('');
    } catch (err) {
      setPwdError(extractApiError(err));
    } finally {
      setIsResettingPwd(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-elevated shrink-0">
          <h3 className="font-bold text-lg text-main">
            {isEdit ? t('employees.modal.editTitle') : t('employees.modal.createTitle')}
          </h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        {tempPassword ? (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-xl bg-success-subtle border border-success-border text-main space-y-2">
              <p className="font-semibold text-sm">{t('employees.hints.tempPasswordNotice')}</p>
              <div className="px-4 py-2.5 bg-surface rounded-xl border border-border font-mono text-lg font-bold text-primary select-all">
                {tempPassword}
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="primary" onClick={onClose}>
                {t('employees.actions.close')}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            {isSelfEditOnly && (
              <div className="p-3 rounded-xl bg-info-subtle border border-info-border text-sm text-main">
                {t('employees.modal.selfEditNote')}
              </div>
            )}

            {errorMsg && (
              <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm">
                <i className="fa-solid fa-circle-exclamation mr-2" />
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {!isSelfEditOnly && (
                <div>
                  <label className="block text-sm font-semibold text-secondary mb-1.5">
                    {t('employees.fields.fullName')} <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    value={hoTen}
                    onChange={(e) => setHoTen(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 text-sm text-main"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-secondary mb-1.5">
                  {t('employees.fields.email')} <span className="text-danger">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm text-main"
                />
              </div>

              {!isSelfEditOnly && (
                <div>
                  <label className="block text-sm font-semibold text-secondary mb-1.5">
                    {t('employees.fields.username')}
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm text-main"
                  />
                </div>
              )}

              {!isEdit && (
                <div>
                  <label className="block text-sm font-semibold text-secondary mb-1.5">
                    {t('employees.fields.password')}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('employees.fields.passwordPlaceholder')}
                    className="w-full px-3.5 py-2 text-sm text-main"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-secondary mb-1.5">
                  {t('employees.fields.birthday')} {!isEdit && <span className="text-danger">*</span>}
                </label>
                <input
                  type="date"
                  value={ngaySinh}
                  onChange={(e) => setNgaySinh(e.target.value)}
                  required={!isEdit}
                  className="w-full px-3.5 py-2 text-sm text-main"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-secondary mb-1.5">
                  {t('employees.fields.phone')}
                </label>
                <input
                  type="text"
                  value={sdt}
                  onChange={(e) => setSdt(e.target.value)}
                  placeholder="0912345678"
                  className="w-full px-3.5 py-2 text-sm text-main"
                />
              </div>

              {!isSelfEditOnly && (
                <>
                  <Select
                    label={t('employees.fields.unit')}
                    required
                    value={donViId}
                    onChange={setDonViId}
                    searchable={units.length > 7}
                    options={units.map((u) => ({ value: String(u.id), label: u.ten, group: u.khoi_ten }))}
                  />

                  <Select
                    label={t('employees.fields.position')}
                    required
                    value={chucVuId}
                    onChange={setChucVuId}
                    searchable={positions.length > 7}
                    options={positions.map((p) => ({ value: String(p.id), label: p.name }))}
                  />

                  <div>
                    <label className="block text-sm font-semibold text-secondary mb-1.5">
                      {t('employees.fields.title')}
                    </label>
                    <input
                      type="text"
                      value={chucDanh}
                      onChange={(e) => setChucDanh(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm text-main"
                    />
                  </div>

                  <Select
                    label={t('employees.fields.status')}
                    value={trangThai}
                    onChange={(v) => setTrangThai(v as EmployeeStatus)}
                    options={[
                      { value: 'LAM_VIEC', label: t('employees.status.working') },
                      { value: 'NGHI_VIEC', label: t('employees.status.resigned') },
                    ]}
                  />
                </>
              )}
            </div>

            {!isSelfEditOnly && (
              <>
                <div className="pt-2">
                  <label className="flex items-center gap-2.5 text-sm font-semibold text-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPublic}
                      onChange={(e) => setIsPublic(e.target.checked)}
                      className="w-4 h-4 accent-primary cursor-pointer"
                    />
                    {t('employees.fields.isPublic')}
                  </label>
                </div>

                {/* Groups */}
                {groups.length > 0 && (
                  <div className="p-4 bg-surface-elevated border border-border rounded-xl space-y-2">
                    <span className="text-sm font-semibold text-main block">{t('employees.fields.groups')}</span>
                    <div className="flex flex-wrap gap-2">
                      {groups.map((g) => (
                        <label
                          key={g.id}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                            selectedGroupIds.includes(g.id)
                              ? 'bg-primary-subtle border-primary text-primary'
                              : 'bg-surface border-border text-secondary'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedGroupIds.includes(g.id)}
                            onChange={() => toggleGroup(g.id)}
                            className="accent-primary"
                          />
                          {formatGroupName(g.name, currentLang)}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Concurrent assignments */}
                <div className="p-4 bg-surface-elevated border border-border rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-main">{t('employees.fields.concurrentAssignments')}</span>
                    <Button type="button" size="sm" variant="outline" icon="fa-plus" onClick={addAssignment}>
                      {t('employees.actions.addAssignment')}
                    </Button>
                  </div>
                  {assignments.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center bg-surface p-3 rounded-xl border border-border">
                      <div className="sm:col-span-2">
                        <Select
                          value={item.don_vi_id}
                          onChange={(val) =>
                            setAssignments((prev) => prev.map((r, i) => (i === idx ? { ...r, don_vi_id: val } : r)))
                          }
                          options={units.map((u) => ({ value: String(u.id), label: u.ten }))}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Select
                          value={item.chuc_vu_id}
                          onChange={(val) =>
                            setAssignments((prev) => prev.map((r, i) => (i === idx ? { ...r, chuc_vu_id: val } : r)))
                          }
                          options={positions.map((p) => ({ value: String(p.id), label: p.name }))}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          value={item.chuc_danh}
                          onChange={(e) =>
                            setAssignments((prev) => prev.map((r, i) => (i === idx ? { ...r, chuc_danh: e.target.value } : r)))
                          }
                          placeholder={t('employees.fields.title')}
                          className="w-full px-3 py-2 text-sm text-main"
                        />
                      </div>
                      <div className="sm:col-span-1 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          onClick={() => setAssignments((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          {t('employees.actions.removeAssignment')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-secondary mb-1.5">
                    {t('employees.fields.notes')}
                  </label>
                  <textarea
                    value={ghiChu}
                    onChange={(e) => setGhiChu(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 text-sm text-main"
                  />
                </div>
              </>
            )}

            {/* Admin Reset Password Panel */}
            {isEdit && isAdmin && onChangePassword && (
              <div className="p-4 bg-surface-elevated border border-border rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-main">{t('employees.modal.resetPasswordSection')}</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => setShowPwdReset((s) => !s)}>
                    {t('employees.actions.resetPassword')}
                  </Button>
                </div>
                {showPwdReset && (
                  <div className="space-y-3 pt-2 border-t border-border">
                    {pwdError && <p className="text-xs text-danger">{pwdError}</p>}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="password"
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        placeholder={t('employees.modal.newPassword')}
                        className="px-3 py-2 text-sm text-main"
                      />
                      <input
                        type="password"
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        placeholder={t('employees.modal.confirmPassword')}
                        className="px-3 py-2 text-sm text-main"
                      />
                    </div>
                    <Select
                      label={t('employees.modal.reasonLabel')}
                      value={reasonCode}
                      onChange={setReasonCode}
                      options={[
                        { value: 'FORGOT_PASSWORD', label: t('employees.modal.reasons.FORGOT_PASSWORD') },
                        { value: 'COMPROMISED', label: t('employees.modal.reasons.COMPROMISED') },
                        { value: 'LOST_ACCESS', label: t('employees.modal.reasons.LOST_ACCESS') },
                        { value: 'OTHER', label: t('employees.modal.reasons.OTHER') },
                      ]}
                    />
                    {reasonCode === 'OTHER' && (
                      <input
                        type="text"
                        value={reasonDetail}
                        onChange={(e) => setReasonDetail(e.target.value)}
                        placeholder={t('employees.modal.reasonDetail')}
                        className="w-full px-3 py-2 text-sm text-main"
                      />
                    )}
                    <Button type="button" size="sm" variant="primary" isLoading={isResettingPwd} onClick={handleResetPasswordSubmit}>
                      {t('employees.actions.resetPassword')}
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
                {t('employees.actions.cancel')}
              </Button>
              <Button type="submit" variant="primary" isLoading={isLoading}>
                {isEdit ? t('employees.actions.save') : t('employees.actions.create')}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
