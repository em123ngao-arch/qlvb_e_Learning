import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@i18n/translate';
import { ApiError, apiClient } from '@lib/apiClient';
import { usePermissions } from '@lib/permissions';
import {
  Course,
  CourseOptionsResponse,
  CoursePaginatedResponse,
  CourseStatus,
} from '@app-types/course';
import { Badge } from '@components/common/Badge';
import { Button } from '@components/common/Button';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { CourseModal } from './components/CourseModal';

const PAGE_SIZE = 9;

function statusVariant(st: CourseStatus): 'warning' | 'success' | 'danger' {
  if (st === 'DANG_MO') return 'success';
  if (st === 'DA_DONG') return 'danger';
  return 'warning';
}

function errorKeyFrom(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const detail = err.data?.detail;
    if (typeof detail === 'string' && detail.startsWith('courses.')) return detail;
  }
  return fallback;
}

export default function CoursesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { can, isSystemAdmin } = usePermissions();

  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedUnit, setSelectedUnit] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);

  const [options, setOptions] = useState<CourseOptionsResponse>({
    categories: [],
    units: [],
    instructors: [],
  });
  const [optionsReloadKey, setOptionsReloadKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [loadErrorKey, setLoadErrorKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ textKey: string; isError?: boolean } | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deleting, setDeleting] = useState<Course | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteErrorKey, setDeleteErrorKey] = useState<string | null>(null);
  const [statusBusyId, setStatusBusyId] = useState<number | null>(null);

  const canManageOwn = !isSystemAdmin && (can('add_course') || can('change_course'));
  const showStatusFilter = isSystemAdmin || canManageOwn;

  const showToast = (textKey: string, isError = false) => {
    setToast({ textKey, isError });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let ignore = false;
    apiClient
      .get<CourseOptionsResponse>('/api/courses/options/')
      .then((res) => {
        if (!ignore && res) setOptions(res);
      })
      .catch(() => {
        // options failure handled gracefully by empty selectors
      });
    return () => {
      ignore = true;
    };
  }, [optionsReloadKey]);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
    if (searchQuery.trim()) params.append('search', searchQuery.trim());
    if (selectedCategory) params.append('danh_muc', selectedCategory);
    if (selectedUnit) params.append('don_vi', selectedUnit);
    if (selectedStatus) params.append('trang_thai', selectedStatus);
    if (onlyMine) params.append('mine', 'true');

    apiClient
      .get<CoursePaginatedResponse<Course>>(`/api/courses/?${params.toString()}`)
      .then((res) => {
        if (ignore) return;
        setCourses(res.results || []);
        setTotal(res.count || 0);
        setLoadErrorKey(null);
        setIsLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        setLoadErrorKey(errorKeyFrom(err, 'courses.messages.fetchError'));
        setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [page, searchQuery, selectedCategory, selectedUnit, selectedStatus, onlyMine, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  const handleSaveCourse = async (formData: FormData) => {
    setIsSubmitting(true);
    try {
      if (editing) {
        await apiClient.patch(`/api/courses/${editing.id}/`, formData);
        showToast('courses.messages.updateSuccess');
      } else {
        await apiClient.post('/api/courses/', formData);
        showToast('courses.messages.createSuccess');
      }
      setReloadKey((k) => k + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickStatus = async (course: Course, nextStatus: CourseStatus) => {
    setStatusBusyId(course.id);
    try {
      await apiClient.patch(`/api/courses/${course.id}/`, { trang_thai: nextStatus });
      showToast('courses.messages.statusUpdated');
      setReloadKey((k) => k + 1);
    } catch (err) {
      showToast(errorKeyFrom(err, 'courses.messages.saveError'), true);
    } finally {
      setStatusBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/courses/${deleting.id}/`);
      setDeleting(null);
      setDeleteErrorKey(null);
      if (courses.length === 1 && page > 1) setPage((p) => p - 1);
      showToast('courses.messages.deleteSuccess');
      setReloadKey((k) => k + 1);
    } catch (err) {
      setDeleteErrorKey(errorKeyFrom(err, 'courses.messages.courseInUse'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div
          role="status"
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[9999] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold ${
            toast.isError ? 'bg-danger text-white' : 'bg-success text-white'
          }`}
        >
          <i className={`fa-solid ${toast.isError ? 'fa-circle-xmark' : 'fa-circle-check'}`} />
          {t(toast.textKey)}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface p-6 rounded-2xl border border-border">
        <div>
          <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
            <i className="fa-solid fa-graduation-cap text-primary" />
            {t('courses.title')}
          </h1>
          <p className="text-secondary text-sm mt-1">{t('courses.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isSystemAdmin && (
            <Button variant="outline" icon="fa-folder-tree" onClick={() => setIsCategoryModalOpen(true)}>
              {t('courses.manageCategoriesBtn')}
            </Button>
          )}
          {can('add_course') && (
            <Button
              variant="primary"
              icon="fa-plus"
              onClick={() => {
                setEditing(null);
                setIsFormOpen(true);
              }}
            >
              {t('courses.addBtn')}
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-border rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t('courses.filters.searchPlaceholder')}
            className="w-full pl-10 pr-3.5 py-2 text-sm text-main"
          />
        </div>

        <select
          aria-label={t('courses.filters.allCategories')}
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm text-main"
        >
          <option value="">{t('courses.filters.allCategories')}</option>
          {options.categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.ten}
            </option>
          ))}
        </select>

        <select
          aria-label={t('courses.filters.allUnits')}
          value={selectedUnit}
          onChange={(e) => {
            setSelectedUnit(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm text-main"
        >
          <option value="">{t('courses.filters.allUnits')}</option>
          {options.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.ten}
            </option>
          ))}
        </select>

        {showStatusFilter ? (
          <div className="flex items-center gap-2">
            <select
              aria-label={t('courses.filters.allStatuses')}
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="flex-1 min-w-0 px-3 py-2 text-sm text-main"
            >
              <option value="">{t('courses.filters.allStatuses')}</option>
              <option value="NHAP">{t('courses.status.NHAP')}</option>
              <option value="DANG_MO">{t('courses.status.DANG_MO')}</option>
              <option value="DA_DONG">{t('courses.status.DA_DONG')}</option>
            </select>
            {canManageOwn && (
              <button
                type="button"
                onClick={() => {
                  setOnlyMine((v) => !v);
                  setPage(1);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                  onlyMine
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-elevated text-secondary border-border hover:border-primary'
                }`}
              >
                {t('courses.filters.myCourses')}
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-end text-xs text-secondary font-medium px-2">
            {t('courses.filters.openOnlyNote')}
          </div>
        )}
      </div>

      {/* Course Cards */}
      {isLoading ? (
        <div className="bg-surface border border-border rounded-2xl py-16 text-center text-secondary text-sm">
          <i className="fa-solid fa-spinner fa-spin text-primary mr-2" />
          {t('courses.table.loading')}
        </div>
      ) : loadErrorKey ? (
        <div role="alert" className="bg-surface border border-border rounded-2xl py-16 text-center text-danger text-sm">
          {t(loadErrorKey)}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-16 text-center space-y-2">
          <i className="fa-solid fa-book-open text-3xl text-muted" />
          <p className="text-sm font-semibold text-main">
            {searchQuery.trim() || selectedCategory || selectedUnit || selectedStatus || onlyMine
              ? t('courses.table.emptySearch')
              : t('courses.table.empty')}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {courses.map((course) => (
              <article
                key={course.id}
                className="bg-surface border border-border rounded-2xl overflow-hidden flex flex-col hover:border-primary/60 transition-all"
              >
                {/* Cover banner */}
                <div
                  onClick={() => navigate(`/courses/${course.id}`)}
                  className="relative h-36 bg-surface-elevated border-b border-border overflow-hidden cursor-pointer group"
                >
                  {course.anh_bia_url ? (
                    <img
                      src={course.anh_bia_url}
                      alt={course.ten}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary-subtle/50 text-primary">
                      <i className="fa-solid fa-graduation-cap text-4xl opacity-60 group-hover:scale-110 transition-transform" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-surface/90 text-main border border-border shadow-sm">
                      {course.ma_khoa_hoc}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <Badge variant={statusVariant(course.trang_thai)} size="sm">
                      {t(`courses.status.${course.trang_thai}`)}
                    </Badge>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-primary truncate">{course.danh_muc_ten}</p>
                    <h2
                      onClick={() => navigate(`/courses/${course.id}`)}
                      className="text-base font-bold text-main hover:text-primary transition-colors cursor-pointer line-clamp-2"
                    >
                      {course.ten}
                    </h2>
                  </div>

                  <p className="text-xs text-secondary line-clamp-2 min-h-[2.25rem]">
                    {course.mo_ta || t('courses.table.noDescription')}
                  </p>

                  <div className="mt-auto pt-3 border-t border-border space-y-1.5 text-xs text-secondary">
                    <div className="flex items-center gap-2 truncate">
                      <i className="fa-solid fa-chalkboard-user text-primary w-4 text-center shrink-0" />
                      <span className="truncate font-medium text-main">{course.giang_vien_ten}</span>
                    </div>
                    <div className="flex items-center gap-2 truncate">
                      <i className="fa-solid fa-building-columns text-muted w-4 text-center shrink-0" />
                      <span className="truncate">{course.don_vi_ten}</span>
                    </div>
                  </div>
                </div>

                {/* Footer actions */}
                <div className="px-4 py-3 bg-surface-elevated border-t border-border flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/courses/${course.id}`)}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1.5"
                  >
                    <i className="fa-solid fa-eye" />
                    {t('courses.actions.viewDetail')}
                  </button>

                  <div className="flex items-center gap-1">
                    {course.can_change_status && course.trang_thai !== 'DANG_MO' && (
                      <button
                        type="button"
                        disabled={statusBusyId === course.id}
                        title={t('courses.actions.publish')}
                        onClick={() => handleQuickStatus(course, 'DANG_MO')}
                        className="px-2 py-1 rounded-lg text-xs font-semibold bg-success-subtle text-success hover:bg-success hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <i className="fa-solid fa-circle-play mr-1" />
                        {t('courses.actions.publishShort')}
                      </button>
                    )}
                    {course.can_change_status && course.trang_thai === 'DANG_MO' && (
                      <button
                        type="button"
                        disabled={statusBusyId === course.id}
                        title={t('courses.actions.closeCourse')}
                        onClick={() => handleQuickStatus(course, 'DA_DONG')}
                        className="px-2 py-1 rounded-lg text-xs font-semibold bg-warning-subtle text-warning-text hover:bg-warning hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <i className="fa-solid fa-lock mr-1" />
                        {t('courses.actions.closeShort')}
                      </button>
                    )}
                    {course.can_edit && (
                      <button
                        type="button"
                        title={t('courses.actions.edit')}
                        onClick={() => {
                          setEditing(course);
                          setIsFormOpen(true);
                        }}
                        className="p-2 text-secondary hover:text-primary cursor-pointer"
                      >
                        <i className="fa-solid fa-pen-to-square" />
                      </button>
                    )}
                    {course.can_delete && (
                      <button
                        type="button"
                        title={t('courses.actions.delete')}
                        onClick={() => {
                          setDeleteErrorKey(null);
                          setDeleting(course);
                        }}
                        className="p-2 text-secondary hover:text-danger cursor-pointer"
                      >
                        <i className="fa-solid fa-trash-can" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {total > 0 && (
            <div className="flex items-center justify-between px-5 py-3 rounded-2xl border border-border bg-surface text-xs">
              <span className="text-secondary">{t('courses.table.paginationInfo', { from, to, total })}</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  {t('courses.table.prevPage')}
                </Button>
                <span className="font-semibold text-main">
                  {page} / {totalPages}
                </span>
                <Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  {t('courses.table.nextPage')}
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {isCategoryModalOpen && (
        <CategoryManagerModal
          onClose={() => setIsCategoryModalOpen(false)}
          onChanged={() => {
            setOptionsReloadKey((k) => k + 1);
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {isFormOpen && (
        <CourseModal
          key={editing?.id ?? 'new'}
          initialData={editing}
          options={options}
          isSystemAdmin={isSystemAdmin}
          isLoading={isSubmitting}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleSaveCourse}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-sm animate-fade-in">
          <div role="dialog" aria-modal="true" className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-scale-up">
            <div className="px-6 py-4 border-b border-border bg-surface-elevated flex items-center justify-between">
              <h3 className="font-bold text-lg text-main">{t('courses.deleteTitle')}</h3>
              <button
                type="button"
                onClick={() => {
                  setDeleting(null);
                  setDeleteErrorKey(null);
                }}
                className="text-secondary hover:text-main p-1 cursor-pointer"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-secondary">
                {t('courses.deleteDesc', { name: `${deleting.ma_khoa_hoc} — ${deleting.ten}` })}
              </p>
              {deleteErrorKey && (
                <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm">
                  {t(deleteErrorKey)}
                </div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isDeleting}
                  onClick={() => {
                    setDeleting(null);
                    setDeleteErrorKey(null);
                  }}
                >
                  {t('courses.actions.cancel')}
                </Button>
                <Button type="button" variant="danger" isLoading={isDeleting} onClick={handleConfirmDelete}>
                  {t('courses.actions.delete')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
