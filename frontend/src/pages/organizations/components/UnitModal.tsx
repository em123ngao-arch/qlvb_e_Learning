import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { Region, Unit, UnitFormData } from '@app-types/organization';
import { Button } from '@components/common/Button';
import { Select } from '@components/common/Select';

interface UnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: UnitFormData) => Promise<void>;
  initialData?: Unit | null;
  regions: Region[];
  isLoading?: boolean;
}

export const UnitModal: React.FC<UnitModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  regions,
  isLoading = false,
}) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<UnitFormData>(() =>
    initialData
      ? {
          khoi: initialData.khoi,
          stt_uu_tien: initialData.stt_uu_tien,
          ten: initialData.ten || '',
          dia_chi: initialData.dia_chi || '',
          dien_thoai: initialData.dien_thoai || '',
          email: initialData.email || '',
          is_public: initialData.is_public ?? true,
          ghi_chu: initialData.ghi_chu || '',
        }
      : {
          khoi: regions.length > 0 ? regions[0].id : '',
          stt_uu_tien: '',
          ten: '',
          dia_chi: '',
          dien_thoai: '',
          email: '',
          is_public: true,
          ghi_chu: '',
        }
  );
  const [errorKey, setErrorKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (name === 'stt_uu_tien') {
      setFormData((prev) => ({ ...prev, [name]: value === '' ? '' : parseInt(value, 10) || '' }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    if (errorKey) setErrorKey(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.khoi) {
      setErrorKey('organizations.messages.regionRequired');
      return;
    }
    if (!formData.ten.trim()) {
      setErrorKey('organizations.messages.nameRequired');
      return;
    }

    try {
      const payload: UnitFormData = {
        ...formData,
        stt_uu_tien: formData.stt_uu_tien === '' ? (undefined as unknown as '') : formData.stt_uu_tien,
      };
      await onSubmit(payload);
      onClose();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'data' in err) {
        const apiErr = (err as { data?: Record<string, string[] | string> }).data;
        const field = (['khoi', 'ten', 'stt_uu_tien', 'dia_chi', 'dien_thoai', 'email'] as const).find(
          (k) => apiErr?.[k]
        );
        if (field && apiErr) {
          const val = apiErr[field];
          setErrorKey(Array.isArray(val) ? val[0] : val);
        } else if (typeof apiErr?.detail === 'string') {
          setErrorKey(apiErr.detail);
        } else {
          setErrorKey('organizations.messages.fetchError');
        }
      } else {
        setErrorKey('organizations.messages.fetchError');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-scale-up max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-elevated shrink-0">
          <h3 className="font-bold text-lg text-main">
            {initialData ? t('organizations.unit.editTitle') : t('organizations.unit.createTitle')}
          </h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {errorKey && (
            <div role="alert" className="p-3 text-sm text-danger bg-danger-subtle border border-danger-border rounded-xl">
              <i className="fa-solid fa-circle-exclamation mr-2" />
              {t(errorKey)}
            </div>
          )}

          <Select
            label={t('organizations.unit.regionLabel')}
            required
            value={formData.khoi ? String(formData.khoi) : ''}
            onChange={(val) => {
              setFormData((prev) => ({ ...prev, khoi: val === '' ? '' : parseInt(val, 10) }));
              if (errorKey) setErrorKey(null);
            }}
            placeholder={t('organizations.unit.regionPlaceholder')}
            leftIcon="fa-layer-group"
            searchable={regions.length > 7}
            options={regions.map((r) => ({ value: String(r.id), label: r.ten }))}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-secondary mb-1.5">
                {t('organizations.unit.nameLabel')} <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                name="ten"
                value={formData.ten}
                onChange={handleChange}
                placeholder={t('organizations.unit.namePlaceholder')}
                className="w-full px-3.5 py-2 text-sm text-main"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-secondary mb-1.5">
                {t('organizations.unit.priorityLabel')}
              </label>
              <input
                type="number"
                name="stt_uu_tien"
                value={formData.stt_uu_tien}
                onChange={handleChange}
                placeholder={t('organizations.unit.priorityPlaceholder')}
                min={1}
                className="w-full px-3.5 py-2 text-sm text-main"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-secondary mb-1.5">
                {t('organizations.unit.phoneLabel')}
              </label>
              <input
                type="text"
                name="dien_thoai"
                value={formData.dien_thoai}
                onChange={handleChange}
                placeholder={t('organizations.unit.phonePlaceholder')}
                className="w-full px-3.5 py-2 text-sm text-main"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-secondary mb-1.5">
                {t('organizations.unit.emailLabel')}
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder={t('organizations.unit.emailPlaceholder')}
                className="w-full px-3.5 py-2 text-sm text-main"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-secondary mb-1.5">
              {t('organizations.unit.addressLabel')}
            </label>
            <input
              type="text"
              name="dia_chi"
              value={formData.dia_chi}
              onChange={handleChange}
              placeholder={t('organizations.unit.addressPlaceholder')}
              className="w-full px-3.5 py-2 text-sm text-main"
            />
          </div>

          <div>
            <label className="flex items-center gap-2.5 text-sm font-semibold text-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                name="is_public"
                checked={formData.is_public}
                onChange={handleChange}
                className="w-4 h-4 accent-primary cursor-pointer"
              />
              {t('organizations.unit.isPublicLabel')}
            </label>
            <p className="mt-1 text-xs text-muted">{t('organizations.unit.isPublicHelp')}</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-secondary mb-1.5">
              {t('organizations.unit.notesLabel')}
            </label>
            <textarea
              name="ghi_chu"
              value={formData.ghi_chu}
              onChange={handleChange}
              placeholder={t('organizations.unit.notesPlaceholder')}
              rows={2}
              className="w-full px-3.5 py-2 text-sm text-main"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
              {t('organizations.actions.cancel')}
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading}>
              {initialData ? t('organizations.actions.save') : t('organizations.actions.create')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
