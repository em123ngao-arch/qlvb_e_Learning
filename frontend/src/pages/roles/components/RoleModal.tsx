import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { Role } from '@app-types/authorization';
import { Button } from '@components/common/Button';

interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
  initialData?: Role | null;
  isLoading?: boolean;
}

export const RoleModal: React.FC<RoleModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState(initialData?.name ?? '');
  const [errorKey, setErrorKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorKey('roles.messages.nameRequired');
      return;
    }
    try {
      await onSubmit(name.trim());
      onClose();
    } catch (err: unknown) {
      const data = err && typeof err === 'object' && 'data' in err ? ((err as { data?: { name?: string[]; detail?: string } }).data ?? {}) : {};
      setErrorKey(data.name?.[0] || data.detail || 'roles.messages.fetchError');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-scale-up">
        <div className="px-6 py-4 border-b border-border bg-surface-elevated flex items-center justify-between">
          <h3 className="font-bold text-lg text-main">
            {initialData ? t('roles.editTitle') : t('roles.createTitle')}
          </h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorKey && (
            <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm">
              {t(errorKey)}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-secondary mb-1.5">
              {t('roles.nameLabel')} <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorKey(null);
              }}
              placeholder={t('roles.namePlaceholder')}
              className="w-full px-3.5 py-2 text-sm text-main"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
              {t('roles.actions.cancel')}
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading}>
              {initialData ? t('roles.actions.save') : t('roles.actions.create')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
