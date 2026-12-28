import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from '@i18n/translate';
import { ApiError, apiClient } from '@lib/apiClient';
import { usePermissions } from '@lib/permissions';
import { Course, CourseOptionsResponse, CourseStatus } from '@app-types/course';
import { Badge } from '@components/common/Badge';
import { Button } from '@components/common/Button';
import { CourseModal } from './components/CourseModal';

function statusVariant(st: CourseStatus): 'warning' | 'success' | 'danger' {
  if (st === 'DANG_MO') return 'success';
  if (st === 'DA_DONG') return 'danger';
  return 'warning';
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isSystemAdmin } = usePermissions();

  const [course, setCourse] = useState<Course | null>(null);
  const [options, setOptions] = useState<CourseOptionsResponse>({
    categories: [],
    units: [],
    instructors: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let ignore = false;
    apiClient
      .get<Course>(`/api/courses/${id}/`)
      .then((res) => {
        if (!ignore) {
          setCourse(res);
          setErrorKey(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          const detail = err instanceof ApiError && typeof err.data?.detail === 'string' ? err.data.detail : 'courses.messages.notFound';
          setErrorKey(detail.startsWith('courses.') ? detail : 'courses.messages.notFound');
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    if (!course?.can_edit) return;
    let ignore = false;
    apiClient
      .get<CourseOptionsResponse>('/api/courses/options/')
      .then((res) => {
        if (!ignore && res) setOptions(res);
      })
      .catch(() => {
        // ignore dropdown preload error
      });
    return () => {
      ignore = true;
    };
  }, [course?.can_edit]);

  const handleUpdate = async (formData: FormData) => {
    if (!course) return;
    setIsSaving(true);
    try {
      await apiClient.patch(`/api/courses/${course.id}/`, formData);
      setReloadKey((k) => k + 1);
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatus = async (nextStatus: CourseStatus) => {
    if (!course) return;
    setStatusBusy(true);
    try {
      const updated = await apiClient.patch<Course>(`/api/courses/${course.id}/`, { trang_thai: nextStatus });
      setCourse(updated);
    } finally {
      setStatusBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-surface border border-border rounded-2xl py-16 text-center text-secondary text-sm">
        <i className="fa-solid fa-spinner fa-spin text-primary mr-2" />
        {t('courses.table.loading')}
      </div>
    );
  }

  if (errorKey || !course) {
    return (
      <div className="bg-surface border border-border rounded-2xl p-8 text-center space-y-4">
        <i className="fa-solid fa-circle-exclamation text-danger text-3xl" />
        <p className="text-main font-semibold">{t(errorKey || 'courses.messages.notFound')}</p>
        <Button variant="secondary" icon="fa-arrow-left" onClick={() => navigate('/courses')}>
          {t('courses.detail.backToList')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Button variant="secondary" size="sm" icon="fa-arrow-left" onClick={() => navigate('/courses')}>
          {t('courses.detail.backToList')}
        </Button>

        <div className="flex items-center gap-2 flex-wrap">
          {course.can_change_status && course.trang_thai !== 'DANG_MO' && (
            <Button
              size="sm"
              variant="primary"
              icon="fa-circle-play"
              isLoading={statusBusy}
              onClick={() => handleQuickStatus('DANG_MO')}
            >
              {t('courses.actions.publish')}
            </Button>
          )}
          {course.can_change_status && course.trang_thai === 'DANG_MO' && (
            <Button
              size="sm"
              variant="outline"
              icon="fa-lock"
              isLoading={statusBusy}
              onClick={() => handleQuickStatus('DA_DONG')}
            >
              {t('courses.actions.closeCourse')}
            </Button>
          )}
          {course.can_edit && (
            <Button size="sm" variant="outline" icon="fa-pen-to-square" onClick={() => setIsEditOpen(true)}>
              {t('courses.actions.edit')}
            </Button>
          )}
        </div>
      </div>

      {/* Hero Info Card */}
      <div className="bg-surface border border-border rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-3">
        <div className="h-56 lg:h-auto bg-surface-elevated border-b lg:border-b-0 lg:border-r border-border flex items-center justify-center overflow-hidden">
          {course.anh_bia_url ? (
            <img src={course.anh_bia_url} alt={course.ten} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-primary-subtle/50 text-primary">
              <i className="fa-solid fa-graduation-cap text-6xl opacity-60" />
            </div>
          )}
        </div>

        <div className="lg:col-span-2 p-6 space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="primary" size="sm">{course.ma_khoa_hoc}</Badge>
            <Badge variant={statusVariant(course.trang_thai)} size="sm">
              {t(`courses.status.${course.trang_thai}`)}
            </Badge>
            <Badge variant="info" size="sm">{course.danh_muc_ten}</Badge>
          </div>

          <h1 className="text-2xl font-bold text-main">{course.ten}</h1>

          <p className="text-sm text-secondary leading-relaxed whitespace-pre-line">
            {course.mo_ta || t('courses.table.noDescription')}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-border">
            <div className="bg-surface-elevated rounded-xl p-3 border border-border">
              <p className="text-xs text-muted">{t('courses.form.instructorLabel')}</p>
              <p className="text-sm font-semibold text-main mt-0.5 truncate">{course.giang_vien_ten}</p>
            </div>
            <div className="bg-surface-elevated rounded-xl p-3 border border-border">
              <p className="text-xs text-muted">{t('courses.form.unitLabel')}</p>
              <p className="text-sm font-semibold text-main mt-0.5 truncate">{course.don_vi_ten}</p>
            </div>
            <div className="bg-surface-elevated rounded-xl p-3 border border-border">
              <p className="text-xs text-muted">{t('courses.detail.updatedAt')}</p>
              <p className="text-sm font-semibold text-main mt-0.5">
                {new Date(course.updated_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Phase 2 Integration Slots for lessons, enrollments, assessments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-main flex items-center gap-2">
              <i className="fa-solid fa-circle-play text-primary" />
              {t('courses.detail.lessonsSlotTitle')}
            </h2>
            <Badge variant="info" size="sm">{t('courses.detail.moduleSlotBadge')}</Badge>
          </div>
          <p className="text-sm text-secondary leading-relaxed">{t('courses.detail.lessonsSlotDesc')}</p>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-6 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-main flex items-center gap-2">
              <i className="fa-solid fa-clipboard-check text-success" />
              {t('courses.detail.enrollAssessSlotTitle')}
            </h2>
            <Badge variant="info" size="sm">{t('courses.detail.moduleSlotBadge')}</Badge>
          </div>
          <p className="text-sm text-secondary leading-relaxed">{t('courses.detail.enrollAssessSlotDesc')}</p>
        </div>
      </div>

      {isEditOpen && (
        <CourseModal
          key={course.id}
          initialData={course}
          options={options}
          isSystemAdmin={isSystemAdmin}
          isLoading={isSaving}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  );
}
