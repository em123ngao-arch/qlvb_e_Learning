import React, { useState } from 'react';
import { ActivePageId } from '@app-types/navigation';
import { useTranslation } from '@i18n/translate';
import { Logo } from '@components/common/Logo';
import { MAIN_MODULES } from '@lib/constants';
import { useVisibleModules } from '@lib/navPermissions';

interface AppSidebarProps {
  onCloseMobile: () => void;
  onCollapse?: () => void;
  activePage: ActivePageId;
  onNavigate: (pageId: ActivePageId) => void;
  isCollapsed?: boolean;
  onExpandSidebar?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export default function AppSidebar({
  onCloseMobile,
  onCollapse,
  activePage,
  onNavigate,
  isCollapsed = false,
  onExpandSidebar,
  isPinned = false,
  onTogglePin,
}: AppSidebarProps) {
  const { t } = useTranslation();
  const visibleModules = useVisibleModules();

  // Mặc định mở sẵn nhóm Tổ chức & Nhân sự để thấy đầy đủ CBNV, Chức vụ, Phòng ban, Phân quyền ngay khi vào app
  const [expandedModIds, setExpandedModIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = { system: true };
    MAIN_MODULES.forEach((mod) => {
      if (mod.subItems.some((s) => s.id === activePage)) {
        initial[mod.id] = true;
      }
    });
    return initial;
  });

  const toggleExpand = (modId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setExpandedModIds((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const getModuleLabel = (modId: string, fallback: string) => {
    const key = `navigation.${modId}`;
    const val = t(key);
    return val !== key ? val : fallback;
  };

  const getSubItemLabel = (subId: string, fallback: string) => {
    const navKey = `navigation.${subId}`;
    const val = t(navKey);
    return val !== navKey ? val : fallback;
  };

  const activeModule = visibleModules.find((mod) =>
    mod.subItems.some((s) => s.id === activePage)
  );
  const activeId = activeModule?.id || 'dashboard';

  // Trạng thái thu gọn 72px Icon Rail (trải đều icon chuẩn QuanLyVanBan_TLBM)
  if (isCollapsed) {
    return (
      <aside
        className="w-full h-full flex flex-col items-center justify-between bg-sidebar border-r border-subtle select-none py-3 px-1.5 overflow-hidden"
        aria-label={t('sidebar.collapsedAria')}
      >
        <div className="w-10 h-10 flex items-center justify-center shrink-0">
          <button
            type="button"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-secondary hover:text-main hover:bg-surface-hover transition-colors cursor-pointer"
            onClick={() => onExpandSidebar?.()}
            title={t('sidebar.expand')}
            aria-label={t('sidebar.expand')}
          >
            <i className="fa-solid fa-bars text-base" />
          </button>
        </div>

        <div className="flex-1 w-full flex flex-col justify-evenly items-center my-2">
          {visibleModules.map((mod) => {
            const isDirectPage = mod.subItems.length <= 1;
            const isActive = activeId === mod.id;
            const modLabel = getModuleLabel(mod.id, mod.label);
            return (
              <div key={mod.id} className="relative flex items-center justify-center w-full">
                <button
                  type="button"
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center cursor-pointer transition-all duration-200 ${
                    isActive
                      ? 'bg-primary text-white shadow-md scale-105'
                      : 'text-main hover:bg-surface-hover hover:text-primary'
                  }`}
                  onClick={() => {
                    if (isDirectPage) onNavigate(mod.defaultPage);
                    else setExpandedModIds((prev) => ({ ...prev, [mod.id]: true }));
                    onExpandSidebar?.();
                  }}
                  title={modLabel}
                  aria-label={modLabel}
                >
                  <i className={`fa-solid ${mod.icon} text-base`} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="w-full flex justify-center pt-2.5 border-t border-subtle/60">
          <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded-md bg-surface border border-subtle text-muted">
            v2.0
          </span>
        </div>
      </aside>
    );
  }

  // Trạng thái mở rộng 248px (đồng bộ chuẩn QuanLyVanBan_TLBM)
  return (
    <aside
      className="w-[248px] h-full flex flex-col bg-sidebar border-r border-subtle select-none overflow-hidden"
      aria-label={t('sidebar.expandedAria')}
    >
      <div className="sidebar-header h-16 px-3.5 border-b border-subtle flex items-center justify-between shrink-0 bg-sidebar">
        <div
          className="flex items-center gap-2 px-1 cursor-pointer transition-transform hover:scale-[1.02]"
          onClick={() => {
            onNavigate('dashboard');
            if (typeof window !== 'undefined' && window.innerWidth < 1024) onCloseMobile();
          }}
        >
          <Logo size="md" />
        </div>
        <div className="flex items-center gap-1.5">
          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              title={isPinned ? t('sidebar.unpin') : t('sidebar.pin')}
              aria-label={isPinned ? t('sidebar.unpin') : t('sidebar.pin')}
              className={`hidden lg:flex w-7 h-7 rounded-lg border border-subtle items-center justify-center text-xs cursor-pointer transition-all duration-200 ${
                isPinned
                  ? 'bg-primary-subtle text-primary border-primary/30 rotate-45'
                  : 'bg-surface text-muted hover:text-main hover:bg-surface-hover'
              }`}
            >
              <i className="fa-solid fa-thumbtack" />
            </button>
          )}
          <button
            type="button"
            onClick={onCollapse || onCloseMobile}
            title={t('sidebar.collapse')}
            aria-label={t('sidebar.collapse')}
            className="w-7 h-7 rounded-lg border border-subtle bg-surface text-muted hover:text-main hover:bg-surface-hover flex items-center justify-center text-xs cursor-pointer transition-colors"
          >
            <i className="fa-solid fa-chevron-left" />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {visibleModules.map((mod) => {
          const isDirectPage = mod.subItems.length <= 1;
          const isModActive = isDirectPage
            ? activePage === mod.defaultPage
            : mod.subItems.some((s) => s.id === activePage);
          const isExpanded = !isDirectPage && (Boolean(expandedModIds[mod.id]) || isModActive);
          const modLabel = getModuleLabel(mod.id, mod.label);

          // Mục đơn (Trang Chủ / Khóa Học)
          if (isDirectPage) {
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.defaultPage)}
                className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isModActive
                    ? 'bg-primary text-white shadow-md'
                    : 'text-main hover:bg-surface-hover hover:text-primary'
                }`}
              >
                <i className={`fa-solid ${mod.icon} text-base w-5 text-center`} />
                <span className="truncate flex-1">{getSubItemLabel(mod.defaultPage, mod.label)}</span>
              </button>
            );
          }

          // Nhóm đang mở: Thẻ nổi trắng bo tròn chuẩn QuanLyVanBan_TLBM
          if (isExpanded) {
            return (
              <div
                key={mod.id}
                className="bg-surface rounded-2xl border border-primary/25 shadow-sm p-2 space-y-1 transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={(e) => toggleExpand(mod.id, e)}
                  className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left cursor-pointer hover:bg-primary-subtle/40 transition-colors"
                >
                  <i className={`fa-solid ${mod.icon} text-base w-5 text-center text-primary`} />
                  <span className="text-sm font-bold text-primary truncate flex-1">{modLabel}</span>
                  <i className="fa-solid fa-chevron-up text-xs text-primary" />
                </button>

                <div className="pt-1 border-t border-subtle/60 space-y-0.5">
                  {mod.subItems.map((sub) => {
                    const isSubActive = activePage === sub.id;
                    const subLabel = getSubItemLabel(sub.id, sub.label);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => onNavigate(sub.id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs transition-all cursor-pointer ${
                          isSubActive
                            ? 'bg-primary-subtle text-primary font-bold'
                            : 'text-main hover:bg-primary-subtle/30 hover:text-primary font-medium'
                        }`}
                      >
                        <i
                          className={`fa-solid ${sub.icon} text-xs w-4 text-center ${
                            isSubActive ? 'text-primary' : 'text-secondary'
                          }`}
                        />
                        <span className="truncate flex-1">{subLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          // Nhóm đang thu gọn
          return (
            <button
              key={mod.id}
              type="button"
              onClick={(e) => toggleExpand(mod.id, e)}
              className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold transition-all duration-200 cursor-pointer ${
                isModActive
                  ? 'bg-primary text-white shadow-md'
                  : 'text-main hover:bg-surface-hover hover:text-primary'
              }`}
            >
              <i className={`fa-solid ${mod.icon} text-base w-5 text-center`} />
              <span className="truncate flex-1">{modLabel}</span>
              <i className="fa-solid fa-chevron-down text-xs text-muted" />
            </button>
          );
        })}
      </nav>

      {/* Chân Sidebar chuẩn QuanLyVanBan_TLBM: chấm xanh trực tuyến + phiên bản + năm */}
      <div className="sidebar-footer shrink-0 border-t border-subtle px-4 py-3 bg-sidebar flex items-center justify-between">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
              title={t('sidebar.onlineStatus')}
            />
            <span className="text-xs font-semibold text-main truncate">{t('app.shortName')}</span>
          </div>
          <span className="text-xs text-muted mt-0.5">{t('sidebar.versionLabel')}</span>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-surface border border-subtle text-muted font-semibold shrink-0">
          2026
        </span>
      </div>
    </aside>
  );
}
