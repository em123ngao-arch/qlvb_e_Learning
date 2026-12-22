import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { Button } from '@components/common/Button';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (password: string) => Promise<void>;
  name: string;
  isLoading: boolean;
  errorMessage: string | null;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  name,
  isLoading,
  errorMessage,
}) => {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm(password);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-scale-up">
        <div className="px-6 py-4 border-b border-border bg-surface-elevated flex items-center justify-between">
          <h3 className="font-bold text-lg text-main flex items-center gap-2">
            <i className="fa-solid fa-triangle-exclamation text-danger" />
            {t('employees.deleteModal.title')}
          </h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-secondary">{t('employees.deleteModal.desc', { name })}</p>

          <div>
            <label className="block text-sm font-semibold text-secondary mb-1.5">
              {t('employees.deleteModal.passwordLabel')} <span className="text-danger">*</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('employees.deleteModal.passwordPlaceholder')}
              required
              className="w-full px-3.5 py-2 text-sm text-main"
              autoFocus
            />
          </div>

          {errorMessage && (
            <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm">
              {errorMessage}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
              {t('employees.actions.cancel')}
            </Button>
            <Button type="submit" variant="danger" isLoading={isLoading}>
              {t('employees.deleteModal.confirm')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
