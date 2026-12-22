import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { ApiError, apiClient, downloadBlob } from '@lib/apiClient';
import { ExcelImportResponse } from '@app-types/employee';
import { Button } from '@components/common/Button';

interface EmployeeImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (count: number) => void;
}

export const EmployeeImportModal: React.FC<EmployeeImportModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Array<{ row: number; field?: string; message: string }>>([]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg(t('employees.import.fileRequired'));
      return;
    }
    setIsUploading(true);
    setErrorMsg(null);
    setRowErrors([]);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await apiClient.post<ExcelImportResponse>('/api/accounts/employees/import/', form);
      onSuccess(res.created_count || 0);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const data = err.data as unknown as ExcelImportResponse & { detail?: string };
        setErrorMsg(t(data?.message || data?.detail || 'employees.import.invalidFile'));
        setRowErrors(Array.isArray(data?.errors) ? data.errors : []);
      } else {
        setErrorMsg(t('common.networkError'));
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-scale-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-elevated">
          <h3 className="font-bold text-lg text-main">{t('employees.import.title')}</h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated border border-border">
            <span className="text-xs text-secondary">{t('employees.import.downloadTemplate')}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon="fa-download"
              onClick={() => downloadBlob('/api/accounts/employees/template/', 'mau_import_cbnv.xlsx')}
            >
              Excel
            </Button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-secondary mb-1.5">
              {t('employees.import.selectFile')}
            </label>
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setErrorMsg(null);
                setRowErrors([]);
              }}
              className="w-full px-3 py-2 text-sm text-main"
            />
          </div>

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm space-y-2">
              <div className="font-semibold">{errorMsg}</div>
              {rowErrors.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
                  {rowErrors.map((err, idx) => (
                    <div key={idx}>
                      Dòng {err.row} ({err.field || '—'}): {t(err.message)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('employees.actions.cancel')}
            </Button>
            <Button type="submit" variant="primary" isLoading={isUploading}>
              {isUploading ? t('employees.import.importing') : t('employees.import.submit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
