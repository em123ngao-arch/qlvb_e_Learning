import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@i18n/translate';
import { apiClient } from '@lib/apiClient';
import { usePermissions } from '@lib/permissions';
import { Course, CoursePaginatedResponse } from '@app-types/course';
import { Employee } from '@app-types/employee';
import { Badge } from '@components/common/Badge';

type StreamTab = 'courses' | 'staff';

interface NotificationEntry {
  id: string;
  code?: string;
  title: string;
  meta: string;
  time: string;
  statusTag?: string;
  to: string;
}

interface DashboardStaffPayload {
  recentEmployees?: Employee[];
}

const READ_STORAGE_KEY = 'elearning_read_notifications';

function loadReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

export default function NotificationStreams() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { loaded, can } = usePermissions();
  const canViewCourses = loaded && can('view_course');

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<StreamTab>('courses');
  const [readIds, setReadIds] = useState<Set<string>>(loadReadIds);
  const [courseItems, setCourseItems] = useState<NotificationEntry[]>([]);
  const [staffItems, setStaffItems] = useState<NotificationEntry[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    let ignore = false;

    if (canViewCourses) {
      apiClient
        .get<CoursePaginatedResponse<Course>>('/api/courses/?page_size=5')
        .then((res) => {
          if (ignore) return;
          const items: NotificationEntry[] = (res?.results || []).map((c) => ({
            id: `course-${c.id}`,
            code: c.ma_khoa_hoc,
            title: c.ten,
            meta: `${c.giang_vien_ten} • ${c.don_vi_ten}`,
            time: new Date(c.updated_at).toLocaleDateString(),
            statusTag: c.trang_thai,
            to: `/courses/${c.id}`,
          }));
          setCourseItems(items);
        })
        .catch(() => {
          if (!ignore) setCourseItems([]);
        });
    }

    apiClient
      .get<DashboardStaffPayload>('/api/dashboard/overview/')
      .then((res) => {
        if (ignore) return;
        const items: NotificationEntry[] = (res?.recentEmployees || []).map((emp) => ({
          id: `staff-${emp.id}`,
          title: emp.ho_ten,
          meta: `${emp.chuc_vu_ten || 'CBNV'} • ${emp.don_vi_ten || ''}`.replace(/\s*•\s*$/, ''),
          time: emp.created_at ? new Date(emp.created_at).toLocaleDateString() : '',
          to: '/employees',
        }));
        setStaffItems(items);
      })
      .catch(() => {
        if (!ignore) setStaffItems([]);
      });

    return () => {
      ignore = true;
    };
  }, [loaded, canViewCourses]);

  const persistReadIds = (next: Set<string>) => {
    setReadIds(next);
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(next)));
    } catch {
      // ignore storage quota errors
    }
  };

  const unreadCourses = courseItems.filter((item) => !readIds.has(item.id)).length;
  const unreadStaff = staffItems.filter((item) => !readIds.has(item.id)).length;
  const totalUnread = unreadCourses + unreadStaff;

  const currentItems = activeTab === 'courses' ? courseItems : staffItems;

  const handleItemClick = (entry: NotificationEntry) => {
    const next = new Set(readIds);
    next.add(entry.id);
    persistReadIds(next);
    setIsOpen(false);
    navigate(entry.to);
  };

  const handleMarkAllRead = () => {
    const next = new Set(readIds);
    [...courseItems, ...staffItems].forEach((item) => next.add(item.id));
    persistReadIds(next);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title={t('header.notifications')}
        aria-label={t('header.notifications')}
        className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-hover transition-colors cursor-pointer"
      >
        <i className="fa-regular fa-bell text-base" />
        {totalUnread > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-xs font-bold flex items-center justify-center leading-none">
            {totalUnread > 9 ? '9+' : totalUnread}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-surface border border-border rounded-2xl shadow-xl overflow-hidden z-50 animate-fade-in">
          {/* Header */}
          <div className="px-4 py-3 border-b border-border bg-surface-elevated flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-main flex items-center gap-2">
              <i className="fa-solid fa-bell text-primary" />
              {t('notifications.title')}
            </h3>
            {totalUnread > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>

          {/* 2 Tabs: Courses & Staff */}
          <div className="grid grid-cols-2 border-b border-border bg-surface-elevated/60 p-1.5 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('courses')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'courses'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-secondary hover:bg-surface-hover hover:text-main'
              }`}
            >
              <i className="fa-solid fa-graduation-cap" />
              <span>{t('notifications.tabs.courses')}</span>
              {unreadCourses > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold leading-none ${
                  activeTab === 'courses' ? 'bg-white/25 text-white' : 'bg-primary-subtle text-primary'
                }`}>
                  {unreadCourses}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'staff'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-secondary hover:bg-surface-hover hover:text-main'
              }`}
            >
              <i className="fa-solid fa-users" />
              <span>{t('notifications.tabs.staff')}</span>
              {unreadStaff > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold leading-none ${
                  activeTab === 'staff' ? 'bg-white/25 text-white' : 'bg-primary-subtle text-primary'
                }`}>
                  {unreadStaff}
                </span>
              )}
            </button>
          </div>

          {/* Items list */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {currentItems.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-muted space-y-2">
                <i className="fa-regular fa-bell-slash text-2xl opacity-60" />
                <p>{t('header.noNotifications')}</p>
              </div>
            ) : (
              currentItems.map((entry) => {
                const isUnread = !readIds.has(entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleItemClick(entry)}
                    className={`w-full text-left px-4 py-3 hover:bg-surface-hover transition-colors cursor-pointer block ${
                      isUnread ? 'bg-primary-subtle/25' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {entry.code && (
                            <span className="text-xs font-mono font-bold text-primary">{entry.code}</span>
                          )}
                          {entry.statusTag && (
                            <Badge
                              variant={entry.statusTag === 'DANG_MO' ? 'success' : entry.statusTag === 'DA_DONG' ? 'danger' : 'warning'}
                              size="sm"
                            >
                              {t(`courses.status.${entry.statusTag}`)}
                            </Badge>
                          )}
                        </div>
                        <p className={`text-xs truncate ${isUnread ? 'font-bold text-main' : 'font-medium text-secondary'}`}>
                          {entry.title}
                        </p>
                      </div>
                      {isUnread && <span className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-muted">
                      <span className="truncate">{entry.meta}</span>
                      {entry.time && <span className="shrink-0">{entry.time}</span>}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer quick link */}
          <div className="px-4 py-2.5 border-t border-border bg-surface-elevated/60 text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate(activeTab === 'courses' ? '/courses' : '/employees');
              }}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              {activeTab === 'courses' ? t('notifications.viewAllCourses') : t('notifications.viewAllStaff')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
