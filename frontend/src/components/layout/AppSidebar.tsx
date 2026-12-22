import React, { useEffect, useState } from 'react';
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

  const [expandedModIds, setExpandedModIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    MAIN_MODULES.forEach((mod) => {
      if (mod.subItems.some((s) => s.id === activePage)) {
        initial[mod.id] = true;
      }
    });
    return initial;
  });

  useEffect(() => {
    MAIN_MODULES.forEach((mod) => {
      if (mod.subItems.some((s) => s.id === activePage)) {
        setExpandedModIds((prev) => ({ ...prev, [mod.id]: true }));
      }
    });
  }, [activePage]);

  const toggleExpand = (modId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setExpandedModIds((prev) => ({ ...prev, [modId]: !prev[modId] }));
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

  if (isCollapsed) {
    return (
      <aside
        className="w-full h-full flex flex-col items-center justify-between bg-sidebar border-r border-subtle select-none py-3 px-1.5 overflow-hidden"
        aria-label="Thanh điều hướng thu gọn"
      >
        <div className="w-10 h-10 flex items-center justify-center shrink-0">
          <button
            type="button"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-secondary hover:text-main hover:bg-surface-hover transition-colors cursor-pointer"
            onClick={() => onExpandSidebar?.()}
            title="Mở rộng menu"
          >
            <i className="fa-solid fa-bars text-base" />
          </button>
        </div>

        <div className="flex-1 w-full flex flex-col justify-start gap-4 items-center my-4">
          {visibleModules.map((mod) => {
            const isDirectPage = mod.subItems.length <= 1;
            const isActive = activeId === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                className={`w-11 h-11 rounded-2xl flex items-center justify-center cursor-pointer transition-all duration-150 ${
                  isActive
                    ? 'bg-primary text-white shadow-md scale-105'
                    : 'text-main hover:bg-surface-hover hover:text-primary'
                }`}
                onClick={() => {
                  if (isDirectPage) onNavigate(mod.defaultPage);
                  else setExpandedModIds((prev) => ({ ...prev, [mod.id]: true }));
                  onExpandSidebar?.();
                }}
                title={mod.label}
              >
                <i className={`fa-solid ${mod.icon} text-base`} />
              </button>
            );
          })}
        </div>

        <div className="pt-2.5 border-t border-subtle/60">
          <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded-md bg-surface border border-subtle text-muted">
            v1.0
          </span>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-[248px] h-full flex flex-col bg-sidebar border-r border-subtle select-none overflow-hidden">
      <div className="sidebar-header h-16 px-3.5 border-b border-subtle flex items-center justify-between shrink-0 bg-sidebar">
        <div
          className="flex items-center gap-2 px-1 cursor-pointer"
          onClick={() => {
            onNavigate('dashboard');
            if (window.innerWidth < 1024) onCloseMobile();
          }}
        >
          <Logo size="md" />
        </div>
        <div className="flex items-center gap-1.5">
          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              title={isPinned ? 'Bỏ ghim Sidebar' : 'Ghim cố định Sidebar'}
              className={`hidden lg:flex w-7 h-7 rounded-lg border border-subtle items-center justify-center text-xs cursor-pointer transition-all ${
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
            title="Thu gọn menu"
            className="w-7 h-7 rounded-lg border border-subtle bg-surface text-muted hover:text-main hover:bg-surface-hover flex items-center justify-center text-xs cursor-pointer"
          >
            <i className="fa-solid fa-chevron-left" />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-2">
        {visibleModules.map((mod) => {
          const isDirectPage = mod.subItems.length <= 1;
          const isActive = activeId === mod.id;
          const isExpanded = Boolean(expandedModIds[mod.id]);

          if (isDirectPage) {
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.defaultPage)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-main hover:bg-surface-hover hover:text-primary'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <i className={`fa-solid ${mod.icon} w-5 text-center`} />
                  <span className="truncate">{getSubItemLabel(mod.defaultPage, mod.label)}</span>
                </span>
                {mod.id === 'elearning' && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-primary-subtle text-primary'}`}>
                    P2
                  </span>
                )}
              </button>
            );
          }

          return (
            <div key={mod.id} className="space-y-1">
              <button
                type="button"
                onClick={(e) => toggleExpand(mod.id, e)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive ? 'bg-primary-subtle text-primary' : 'text-main hover:bg-surface-hover'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <i className={`fa-solid ${mod.icon} w-5 text-center`} />
                  <span className="truncate">{mod.label}</span>
                </span>
                <i className={`fa-solid fa-chevron-down text-xs transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
              </button>

              {isExpanded && (
                <div className="pl-4 space-y-1">
                  {mod.subItems.map((sub) => {
                    const subActive = activePage === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => onNavigate(sub.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-all cursor-pointer ${
                          subActive
                            ? 'bg-primary text-white font-semibold shadow-sm'
                            : 'text-secondary hover:bg-surface-hover hover:text-main'
                        }`}
                      >
                        <i className={`fa-solid ${sub.icon} w-4 text-center text-xs`} />
                        <span className="truncate">{getSubItemLabel(sub.id, sub.label)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer px-4 py-3 border-t border-subtle text-xs text-muted flex items-center justify-between">
        <span>ITC E-Learning</span>
        <span className="font-mono">v1.0</span>
      </div>
    </aside>
  );
}
