import React, { useEffect, useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { ApiError, apiClient } from '@lib/apiClient';
import { CourseCategory } from '@app-types/course';
import { Badge } from '@components/common/Badge';
import { Button } from '@components/common/Button';

interface CategoryManagerModalProps {
  onClose: () => void;
  onChanged: () => void;
}

function extractCategoryError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const data = err.data || {};
    if (typeof data.detail === 'string' && data.detail.startsWith('courses.')) return data.detail;
    for (const key of ['ten', 'thu_tu_hien_thi', 'mo_ta']) {
      const val = data[key];
      if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
    }
  }
  return fallback;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({ onClose, onChanged }) => {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState<CourseCategory | null>(null);
  const [ten, setTen] = useState('');
  const [thuTu, setThuTu] = useState('');
  const [moTa, setMoTa] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    apiClient
      .get<CourseCategory[]>('/api/courses/categories/?all=true')
      .then((res) => {
        if (!ignore) {
          setCategories(Array.isArray(res) ? res : []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setErrorKey(extractCategoryError(err, 'courses.messages.fetchError'));
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const resetForm = () => {
    setEditing(null);
    setTen('');
    setThuTu('');
    setMoTa('');
    setErrorKey(null);
  };

  const handleEdit = (cat: CourseCategory) => {
    setEditing(cat);
    setTen(cat.ten);
    setThuTu(String(cat.thu_tu_hien_thi));
    setMoTa(cat.mo_ta || '');
    setErrorKey(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = ten.trim();
    const cleanOrder = thuTu.trim();
    if (!cleanName) {
      setErrorKey('courses.messages.categoryNameRequired');
      return;
    }
    if (cleanOrder && (!/^\d+$/.test(cleanOrder) || Number(cleanOrder) < 1)) {
      setErrorKey('courses.messages.categoryOrderInvalid');
      return;
    }

    setIsSaving(true);
    setErrorKey(null);
    try {
      const payload: Record<string, unknown> = {
        ten: cleanName,
        mo_ta: moTa.trim(),
      };
      if (cleanOrder) payload.thu_tu_hien_thi = Number(cleanOrder);

      if (editing) {
        await apiClient.put(`/api/courses/categories/${editing.id}/`, payload);
      } else {
        await apiClient.post('/api/courses/categories/', payload);
      }
      resetForm();
      setReloadKey((k) => k + 1);
      onChanged();
    } catch (err) {
      setErrorKey(extractCategoryError(err, 'courses.messages.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (cat: CourseCategory) => {
    setDeletingId(cat.id);
    setErrorKey(null);
    try {
      await apiClient.delete(`/api/courses/categories/${cat.id}/`);
      if (editing?.id === cat.id) resetForm();
      setReloadKey((k) => k + 1);
      onChanged();
    } catch (err) {
      setErrorKey(extractCategoryError(err, 'courses.messages.categoryInUse'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-up"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-elevated">
          <h3 className="font-bold text-lg text-main flex items-center gap-2">
            <i className="fa-solid fa-folder-tree text-primary" />
            {t('courses.categories.title')}
          </h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {errorKey && (
            <div role="alert" className="p-3 text-sm text-danger bg-danger-subtle border border-danger-border rounded-xl">
              {t(errorKey)}
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-surface-elevated border border-border rounded-2xl p-4 space-y-3" noValidate>
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-main">
                {editing ? t('courses.categories.editTitle') : t('courses.categories.createTitle')}
              </p>
              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  {t('courses.actions.cancelEdit')}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-3">
                <label htmlFor="cat-name" className="block text-xs font-semibold text-secondary mb-1">
                  {t('courses.categories.nameLabel')} <span className="text-danger">*</span>
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={ten}
                  onChange={(e) => setTen(e.target.value)}
                  placeholder={t('courses.categories.namePlaceholder')}
                  className="w-full px-3 py-2 text-sm text-main"
                />
              </div>
              <div>
                <label htmlFor="cat-order" className="block text-xs font-semibold text-secondary mb-1">
                  {t('courses.categories.orderLabel')}
                </label>
                <input
                  id="cat-order"
                  type="text"
                  inputMode="numeric"
                  value={thuTu}
                  onChange={(e) => setThuTu(e.target.value)}
                  placeholder={t('courses.categories.orderPlaceholder')}
                  className="w-full px-3 py-2 text-sm text-main"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cat-desc" className="block text-xs font-semibold text-secondary mb-1">
                {t('courses.categories.descLabel')}
              </label>
              <input
                id="cat-desc"
                type="text"
                value={moTa}
                onChange={(e) => setMoTa(e.target.value)}
                placeholder={t('courses.categories.descPlaceholder')}
                className="w-full px-3 py-2 text-sm text-main"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm" isLoading={isSaving}>
                {editing ? t('courses.actions.save') : t('courses.categories.addBtn')}
              </Button>
            </div>
          </form>

          <div className="border border-border rounded-2xl overflow-hidden">
            {isLoading ? (
              <div className="py-8 text-center text-sm text-secondary">
                <i className="fa-solid fa-spinner fa-spin text-primary mr-2" />
                {t('courses.table.loading')}
              </div>
            ) : categories.length === 0 ? (
              <div className="py-8 text-center text-sm text-secondary">{t('courses.categories.empty')}</div>
            ) : (
              <div className="divide-y divide-border">
                {categories.map((cat) => (
                  <div key={cat.id} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-hover">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-muted">#{cat.thu_tu_hien_thi}</span>
                        <span className="font-semibold text-sm text-main truncate">{cat.ten}</span>
                        <Badge variant="info" size="sm">
                          {t('courses.categories.courseCount', { count: cat.course_count })}
                        </Badge>
                      </div>
                      {cat.mo_ta && <p className="text-xs text-secondary mt-0.5 truncate">{cat.mo_ta}</p>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title={t('courses.actions.edit')}
                        onClick={() => handleEdit(cat)}
                        className="p-2 text-secondary hover:text-primary cursor-pointer"
                      >
                        <i className="fa-solid fa-pen-to-square" />
                      </button>
                      <button
                        type="button"
                        title={t('courses.actions.delete')}
                        disabled={deletingId === cat.id}
                        onClick={() => handleDelete(cat)}
                        className="p-2 text-secondary hover:text-danger disabled:opacity-50 cursor-pointer"
                      >
                        <i className={`fa-solid ${deletingId === cat.id ? 'fa-spinner fa-spin' : 'fa-trash-can'}`} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end px-6 py-3.5 border-t border-border bg-surface-elevated">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('courses.actions.close')}
          </Button>
        </div>
      </div>
    </div>
  );
};
