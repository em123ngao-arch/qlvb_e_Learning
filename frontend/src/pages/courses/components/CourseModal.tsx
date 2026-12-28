import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { Course, CourseOptionsResponse, CourseStatus } from '@app-types/course';
import { Button } from '@components/common/Button';

interface CourseModalProps {
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
  options: CourseOptionsResponse;
  isSystemAdmin: boolean;
  initialData?: Course | null;
  isLoading?: boolean;
}

const MAX_COVER_SIZE = 2 * 1024 * 1024;
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,39}$/;

interface FieldErrors {
  ma_khoa_hoc?: string;
  ten?: string;
  danh_muc?: string;
  don_vi?: string;
  giang_vien?: string;
  anh_bia?: string;
  general?: string;
}

export const CourseModal: React.FC<CourseModalProps> = ({
  onClose,
  onSubmit,
  options,
  isSystemAdmin,
  initialData,
  isLoading = false,
}) => {
  const { t } = useTranslation();

  const [maKhoaHoc, setMaKhoaHoc] = useState(initialData?.ma_khoa_hoc ?? '');
  const [ten, setTen] = useState(initialData?.ten ?? '');
  const [moTa, setMoTa] = useState(initialData?.mo_ta ?? '');
  const [danhMuc, setDanhMuc] = useState(
    initialData ? String(initialData.danh_muc) : String(options.categories[0]?.id ?? '')
  );
  const [donVi, setDonVi] = useState(
    initialData ? String(initialData.don_vi) : String(options.units[0]?.id ?? '')
  );
  const [giangVien, setGiangVien] = useState(
    initialData ? String(initialData.giang_vien) : String(options.instructors[0]?.id ?? '')
  );
  const [trangThai, setTrangThai] = useState<CourseStatus>(initialData?.trang_thai ?? 'NHAP');

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>(initialData?.anh_bia_url ?? '');
  const blobUrlRef = useRef<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_COVER_SIZE) {
      setErrors((prev) => ({ ...prev, anh_bia: 'courses.messages.coverTooLarge' }));
      e.target.value = '';
      return;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    blobUrlRef.current = nextUrl;
    setCoverFile(file);
    setPreviewUrl(nextUrl);
    setRemoveCover(false);
    setErrors((prev) => ({ ...prev, anh_bia: undefined, general: undefined }));
  };

  const handleRemoveCover = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setCoverFile(null);
    setPreviewUrl('');
    setRemoveCover(true);
    setErrors((prev) => ({ ...prev, anh_bia: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = maKhoaHoc.trim().toUpperCase();
    const cleanName = ten.trim();
    const next: FieldErrors = {};

    if (!cleanCode) next.ma_khoa_hoc = 'courses.messages.codeRequired';
    else if (!CODE_PATTERN.test(cleanCode)) next.ma_khoa_hoc = 'courses.messages.codeInvalid';
    if (!cleanName) next.ten = 'courses.messages.nameRequired';
    if (!danhMuc) next.danh_muc = 'courses.messages.categoryRequired';
    if (!donVi) next.don_vi = 'courses.messages.unitRequired';
    if (isSystemAdmin && !giangVien) next.giang_vien = 'courses.messages.instructorRequired';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const formData = new FormData();
    formData.append('ma_khoa_hoc', cleanCode);
    formData.append('ten', cleanName);
    formData.append('mo_ta', moTa.trim());
    formData.append('danh_muc', danhMuc);
    formData.append('don_vi', donVi);
    if (isSystemAdmin) {
      formData.append('giang_vien', giangVien);
      formData.append('trang_thai', trangThai);
    }
    if (coverFile) {
      formData.append('anh_bia', coverFile);
    } else if (removeCover && initialData?.anh_bia_url) {
      formData.append('remove_anh_bia', 'true');
    }

    try {
      await onSubmit(formData);
      onClose();
    } catch (err: unknown) {
      const data =
        err && typeof err === 'object' && 'data' in err
          ? ((err as { data?: Record<string, unknown> }).data ?? {})
          : {};
      const first = (val: unknown) => (Array.isArray(val) && typeof val[0] === 'string' ? val[0] : undefined);
      const nextErr: FieldErrors = {
        ma_khoa_hoc: first(data.ma_khoa_hoc),
        ten: first(data.ten),
        danh_muc: first(data.danh_muc),
        don_vi: first(data.don_vi),
        giang_vien: first(data.giang_vien),
        anh_bia: first(data.anh_bia),
      };
      const hasFieldError = Object.values(nextErr).some(Boolean);
      if (!hasFieldError) {
        nextErr.general = typeof data.detail === 'string' ? data.detail : 'courses.messages.saveError';
      }
      setErrors(nextErr);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-up"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-elevated">
          <h3 className="font-bold text-lg text-main">
            {initialData ? t('courses.editTitle') : t('courses.createTitle')}
          </h3>
          <button type="button" onClick={onClose} className="text-secondary hover:text-main p-1 cursor-pointer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto" noValidate>
          {errors.general && (
            <div role="alert" className="p-3 text-sm text-danger bg-danger-subtle border border-danger-border rounded-xl">
              {t(errors.general)}
            </div>
          )}

          {!isSystemAdmin && (
            <div className="p-3 text-xs text-primary bg-primary-subtle border border-primary/20 rounded-xl flex items-start gap-2.5">
              <i className="fa-solid fa-circle-info mt-0.5 shrink-0" />
              <span>{t('courses.form.gvDraftHint')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="course-code" className="block text-sm font-semibold text-secondary mb-1.5">
                {t('courses.form.codeLabel')} <span className="text-danger">*</span>
              </label>
              <input
                id="course-code"
                type="text"
                value={maKhoaHoc}
                onChange={(e) => {
                  setMaKhoaHoc(e.target.value.toUpperCase());
                  setErrors((p) => ({ ...p, ma_khoa_hoc: undefined, general: undefined }));
                }}
                placeholder={t('courses.form.codePlaceholder')}
                className="w-full px-3.5 py-2 text-sm text-main uppercase"
                autoFocus
              />
              {errors.ma_khoa_hoc && <p role="alert" className="mt-1 text-xs text-danger">{t(errors.ma_khoa_hoc)}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="course-name" className="block text-sm font-semibold text-secondary mb-1.5">
                {t('courses.form.nameLabel')} <span className="text-danger">*</span>
              </label>
              <input
                id="course-name"
                type="text"
                value={ten}
                onChange={(e) => {
                  setTen(e.target.value);
                  setErrors((p) => ({ ...p, ten: undefined, general: undefined }));
                }}
                placeholder={t('courses.form.namePlaceholder')}
                className="w-full px-3.5 py-2 text-sm text-main"
              />
              {errors.ten && <p role="alert" className="mt-1 text-xs text-danger">{t(errors.ten)}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="course-category" className="block text-sm font-semibold text-secondary mb-1.5">
                {t('courses.form.categoryLabel')} <span className="text-danger">*</span>
              </label>
              <select
                id="course-category"
                value={danhMuc}
                onChange={(e) => {
                  setDanhMuc(e.target.value);
                  setErrors((p) => ({ ...p, danh_muc: undefined, general: undefined }));
                }}
                className="w-full px-3.5 py-2 text-sm text-main"
              >
                <option value="">{t('courses.form.selectCategory')}</option>
                {options.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.ten}
                  </option>
                ))}
              </select>
              {errors.danh_muc && <p role="alert" className="mt-1 text-xs text-danger">{t(errors.danh_muc)}</p>}
            </div>

            <div>
              <label htmlFor="course-unit" className="block text-sm font-semibold text-secondary mb-1.5">
                {t('courses.form.unitLabel')} <span className="text-danger">*</span>
              </label>
              <select
                id="course-unit"
                value={donVi}
                onChange={(e) => {
                  setDonVi(e.target.value);
                  setErrors((p) => ({ ...p, don_vi: undefined, general: undefined }));
                }}
                className="w-full px-3.5 py-2 text-sm text-main"
              >
                <option value="">{t('courses.form.selectUnit')}</option>
                {options.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.ten}
                  </option>
                ))}
              </select>
              {errors.don_vi && <p role="alert" className="mt-1 text-xs text-danger">{t(errors.don_vi)}</p>}
            </div>
          </div>

          {isSystemAdmin && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="course-instructor" className="block text-sm font-semibold text-secondary mb-1.5">
                  {t('courses.form.instructorLabel')} <span className="text-danger">*</span>
                </label>
                <select
                  id="course-instructor"
                  value={giangVien}
                  onChange={(e) => {
                    setGiangVien(e.target.value);
                    setErrors((p) => ({ ...p, giang_vien: undefined, general: undefined }));
                  }}
                  className="w-full px-3.5 py-2 text-sm text-main"
                >
                  <option value="">{t('courses.form.selectInstructor')}</option>
                  {options.instructors.map((gv) => (
                    <option key={gv.id} value={gv.id}>
                      {gv.ho_ten} ({gv.username})
                    </option>
                  ))}
                </select>
                {errors.giang_vien && <p role="alert" className="mt-1 text-xs text-danger">{t(errors.giang_vien)}</p>}
              </div>

              <div>
                <label htmlFor="course-status" className="block text-sm font-semibold text-secondary mb-1.5">
                  {t('courses.form.statusLabel')}
                </label>
                <select
                  id="course-status"
                  value={trangThai}
                  onChange={(e) => setTrangThai(e.target.value as CourseStatus)}
                  className="w-full px-3.5 py-2 text-sm text-main"
                >
                  <option value="NHAP">{t('courses.status.NHAP')}</option>
                  <option value="DANG_MO">{t('courses.status.DANG_MO')}</option>
                  <option value="DA_DONG">{t('courses.status.DA_DONG')}</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="course-desc" className="block text-sm font-semibold text-secondary mb-1.5">
              {t('courses.form.descLabel')}
            </label>
            <textarea
              id="course-desc"
              value={moTa}
              onChange={(e) => setMoTa(e.target.value)}
              placeholder={t('courses.form.descPlaceholder')}
              rows={3}
              className="w-full px-3.5 py-2 text-sm text-main"
            />
          </div>

          <div>
            <label htmlFor="course-cover" className="block text-sm font-semibold text-secondary mb-1.5">
              {t('courses.form.coverLabel')}
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {previewUrl && (
                <div className="relative w-32 h-20 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-elevated">
                  <img src={previewUrl} alt={ten || maKhoaHoc} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    title={t('courses.form.removeCover')}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-danger text-white text-xs flex items-center justify-center cursor-pointer"
                  >
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>
              )}
              <div className="flex-1">
                <input
                  id="course-cover"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full text-xs text-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-subtle file:text-primary hover:file:bg-primary hover:file:text-white cursor-pointer"
                />
                <p className="mt-1 text-xs text-muted">{t('courses.form.coverHelp')}</p>
              </div>
            </div>
            {errors.anh_bia && <p role="alert" className="mt-1 text-xs text-danger">{t(errors.anh_bia)}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
              {t('courses.actions.cancel')}
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading}>
              {initialData ? t('courses.actions.save') : t('courses.actions.create')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
