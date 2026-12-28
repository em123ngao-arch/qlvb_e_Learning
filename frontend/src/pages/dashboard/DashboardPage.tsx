import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@i18n/translate';
import apiClient, { ApiError } from '@lib/apiClient';
import authService from '@lib/authService';
import { usePermissions } from '@lib/permissions';
import { Employee } from '@app-types/employee';
import { Badge } from '@components/common/Badge';

interface DashboardOverviewResponse {
  kpis: {
    totalEmployees: number;
    totalUnits: number;
    totalRegions: number;
    totalPositions: number;
    totalCourses: number;
  };
  employeesByUnit: Array<{ id: number; name: string; count: number }>;
  recentEmployees: Employee[];
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const session = authService.getSession();

  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    apiClient
      .get<DashboardOverviewResponse>('/api/dashboard/overview/')
      .then((res) => {
        if (!ignore) {
          setData(res);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          if (err instanceof ApiError && err.status === 401) {
            navigate('/login', { replace: true });
            return;
          }
          setError(t('common.networkError'));
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [navigate, t]);

  if (isLoading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-surface rounded-2xl border border-border" />
          ))}
        </div>
        <div className="h-64 bg-surface rounded-2xl border border-border" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-surface border border-border rounded-2xl p-8 text-center space-y-3">
        <i className="fa-solid fa-triangle-exclamation text-danger text-3xl" />
        <p className="text-main font-semibold">{error}</p>
      </div>
    );
  }

  const kpis = data?.kpis;
  const maxUnitCount = Math.max(1, ...(data?.employeesByUnit.map((u) => u.count) ?? [1]));

  const cards = [
    {
      label: t('dashboard.kpis.employees'),
      value: kpis?.totalEmployees ?? 0,
      icon: 'fa-users',
      accent: 'bg-primary-subtle text-primary',
      to: can('view_list_cbnv') ? '/employees' : undefined,
    },
    {
      label: t('dashboard.kpis.units'),
      value: kpis?.totalUnits ?? 0,
      icon: 'fa-sitemap',
      accent: 'bg-success-subtle text-success',
      to: can('view_donvi') ? '/organizations' : undefined,
    },
    {
      label: t('dashboard.kpis.positions'),
      value: kpis?.totalPositions ?? 0,
      icon: 'fa-id-badge',
      accent: 'bg-warning-subtle text-warning-text',
      to: can('view_chucvu') ? '/positions' : undefined,
    },
    {
      label: t('dashboard.kpis.courses'),
      value: kpis?.totalCourses ?? 0,
      icon: 'fa-graduation-cap',
      accent: 'bg-purple-subtle text-purple',
      to: can('view_course') ? '/courses' : undefined,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-surface border border-border rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-main">
            {t('dashboard.welcome', { name: session?.fullName || session?.username || 'User' })}
          </h1>
          <p className="text-sm text-secondary mt-1">{t('dashboard.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            <i className="fa-solid fa-layer-group" />
            {session?.department || 'ITC E-Learning'}
          </Badge>
          <Badge variant="info">
            <i className="fa-solid fa-id-badge" />
            {session?.roleTitle || 'CBNV'}
          </Badge>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            onClick={() => card.to && navigate(card.to)}
            className={`bg-surface border border-border rounded-2xl p-5 flex items-center justify-between gap-4 transition-all ${
              card.to ? 'cursor-pointer hover:border-primary' : ''
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-secondary uppercase tracking-wider">{card.label}</p>
              <p className="text-3xl font-extrabold text-main mt-1.5">{card.value}</p>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 ${card.accent}`}>
              <i className={`fa-solid ${card.icon}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Unit Distribution */}
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-main flex items-center gap-2">
              <i className="fa-solid fa-chart-bar text-primary" />
              {t('dashboard.unitStatsTitle')}
            </h2>
            {can('view_donvi') && (
              <button
                type="button"
                onClick={() => navigate('/organizations')}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                {t('dashboard.viewAll')}
              </button>
            )}
          </div>

          {!data?.employeesByUnit?.length ? (
            <p className="text-sm text-muted py-6 text-center">{t('dashboard.unitStatsEmpty')}</p>
          ) : (
            <div className="space-y-3">
              {data.employeesByUnit.map((unit) => {
                const widthPct = Math.max(6, Math.round((unit.count / maxUnitCount) * 100));
                return (
                  <div key={unit.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-main truncate pr-2">{unit.name}</span>
                      <span className="text-xs font-semibold text-secondary shrink-0">
                        {t('dashboard.staffUnitLabel', { count: unit.count })}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-surface-elevated overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Employees */}
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-main flex items-center gap-2">
              <i className="fa-solid fa-user-clock text-success" />
              {t('dashboard.recentEmployeesTitle')}
            </h2>
            {can('view_list_cbnv') && (
              <button
                type="button"
                onClick={() => navigate('/employees')}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                {t('dashboard.viewAll')}
              </button>
            )}
          </div>

          <div className="divide-y divide-border">
            {(data?.recentEmployees || []).map((emp) => (
              <div key={emp.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-main truncate">{emp.ho_ten}</p>
                  <p className="text-xs text-secondary truncate">
                    {emp.chuc_vu_ten} • {emp.don_vi_ten}
                  </p>
                </div>
                <Badge variant={emp.trang_thai === 'LAM_VIEC' ? 'success' : 'danger'} size="sm">
                  {emp.trang_thai === 'LAM_VIEC' ? t('employees.status.working') : t('employees.status.resigned')}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phase 2 E-learning Hook Banner */}
      <div className="bg-surface border border-border rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-subtle text-purple flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-book-open" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-main">{t('dashboard.phase2BannerTitle')}</h3>
              <Badge variant="success" size="sm">{t('dashboard.phase2ActiveBadge')}</Badge>
            </div>
            <p className="text-sm text-secondary mt-1">{t('dashboard.phase2BannerDesc')}</p>
          </div>
        </div>
        {can('view_course') && (
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
          >
            {t('navigation.courses')}
          </button>
        )}
      </div>
    </div>
  );
}
