import React from 'react';
import { useTranslation } from '@i18n/translate';
import { Button } from '@components/common/Button';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  titleKey: string;
  descKey: string;
  name?: string;
  errorKey?: string | null;
  isLoading?: boolean;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  titleKey,
  descKey,
  name = '',
  errorKey,
  isLoading = false,
}) => {
  const { t } = useTranslation();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-scale-up">
        <div className="px-6 py-4 border-b border-border bg-surface-elevated flex items-center justify-between">
          <h3 className="font-bold text-lg text-main flex items-center gap-2">
            <i className="fa-solid fa-triangle-exclamation text-danger" />
            {t(titleKey)}
          </h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-secondary">{t(descKey, { name })}</p>
          {errorKey && (
            <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm flex items-center gap-2">
              <i className="fa-solid fa-circle-exclamation shrink-0" />
              <span>{t(errorKey)}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
              {t('organizations.actions.cancel')}
            </Button>
            <Button type="button" variant="danger" onClick={onConfirm} isLoading={isLoading}>
              {t('organizations.actions.delete')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
