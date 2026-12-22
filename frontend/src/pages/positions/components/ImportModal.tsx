import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { ApiError, apiClient, downloadBlob } from '@lib/apiClient';
import { PositionImportResult } from '@app-types/position';
import { Button } from '@components/common/Button';

interface ImportModalProps {
  onClose: () => void;
  onImported: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ onClose, onImported }) => {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [result, setResult] = useState<PositionImportResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorKey('positions.import.errors.fileRequired');
      return;
    }
    setIsUploading(true);
    setErrorKey(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await apiClient.post<PositionImportResult>('/api/positions/import/', form);
      setResult(res);
      if (res.imported > 0) onImported();
    } catch (err: unknown) {
      if (err instanceof ApiError && typeof err.data?.detail === 'string') {
        setErrorKey(err.data.detail);
      } else {
        setErrorKey('positions.import.errors.invalidFile');
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-scale-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-elevated">
          <h3 className="font-bold text-lg text-main">{t('positions.import.title')}</h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated border border-border">
            <span className="text-xs text-secondary">{t('positions.import.downloadTemplate')}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon="fa-download"
              onClick={() => downloadBlob('/api/positions/import-template/', 'mau_import_chuc_vu.xlsx')}
            >
              Excel
            </Button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-secondary mb-1.5">
              {t('positions.import.selectFile')}
            </label>
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setErrorKey(null);
                setResult(null);
              }}
              className="w-full px-3 py-2 text-sm text-main"
            />
          </div>

          {errorKey && (
            <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm">
              {t(errorKey)}
            </div>
          )}

          {result && (
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-primary-subtle border border-primary-border text-sm font-semibold text-main">
                {t('positions.import.summary', {
                  total: result.total,
                  imported: result.imported,
                  failed: result.failed,
                })}
              </div>
              {result.errors.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1 text-xs text-danger bg-danger-subtle p-3 rounded-xl">
                  {result.errors.map((err, i) => (
                    <div key={i}>
                      {t('positions.import.rowError', {
                        row: err.row,
                        field: err.field,
                        reason: t(err.code),
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('positions.actions.close')}
            </Button>
            <Button type="submit" variant="primary" isLoading={isUploading}>
              {isUploading ? t('positions.import.importing') : t('positions.import.submit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
