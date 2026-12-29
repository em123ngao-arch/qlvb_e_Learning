import { Logo } from '@components/common/Logo';
import { useTranslation } from '@i18n/translate';
import { MAIN_MODULES } from '@lib/constants';
import { ActivePageId } from '@app-types/navigation';
import { ThemeMode } from '@app-types/theme';
import NotificationStreams from './NotificationStreams';
import ThemeSelector from './ThemeSelector';
import LanguageSwitcher from './LanguageSwitcher';
import UserDropdown from './UserDropdown';

interface AppHeaderProps {
  currentTheme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onToggleTheme?: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen?: boolean;
  onNavigate?: (pageId: ActivePageId) => void;
  activePage?: ActivePageId;
  isScrolled?: boolean;
  onScrollToTop?: () => void;
}

const ACCOUNT_ICONS: Record<string, string> = {
  profile: 'fa-user-gear',
  password: 'fa-key',
  settings: 'fa-gear',
};

export default function AppHeader({
  currentTheme,
  onSelectTheme,
  onToggleTheme,
  onToggleSidebar,
  isSidebarOpen,
  onNavigate,
  activePage,
  isScrolled = false,
  onScrollToTop,
}: AppHeaderProps) {
  const { t } = useTranslation();

  const activeModule = MAIN_MODULES.find((m) => m.subItems.some((s) => s.id === activePage));
  const moduleLabel = activeModule
    ? (t(`navigation.${activeModule.id}`) !== `navigation.${activeModule.id}`
        ? t(`navigation.${activeModule.id}`)
        : activeModule.label)
    : '';
  const pageTitle = activePage ? t(`pages.${activePage}.title`) : t('navigation.dashboard');
  const activeIcon =
    (activePage && ACCOUNT_ICONS[activePage]) || activeModule?.icon || 'fa-gauge-high';

  return (
    <header className="h-16 px-4 bg-header border-b border-subtle flex items-center justify-between shrink-0 z-30 backdrop-blur-md">
      {/* Left: Mobile Menu & Brand Logo (hidden when desktop sidebar is expanded) */}
      <div className="flex items-center gap-2 sm:gap-3.5 shrink min-w-0">
        {!isSidebarOpen && (
          <>
            <button
              type="button"
              className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-secondary hover:text-main hover:bg-surface-hover transition-colors cursor-pointer shrink-0"
              onClick={onToggleSidebar}
              title={t('header.menuTooltip')}
              aria-label={t('header.menuAria')}
            >
              <i className="fa-solid fa-bars text-base" />
            </button>
            <div
              className="flex items-center cursor-pointer transition-transform hover:scale-[1.02] shrink min-w-0"
              onClick={() => onNavigate?.('dashboard')}
              title={t('header.homeTooltip')}
            >
              <Logo size="md" />
            </div>
          </>
        )}
      </div>

      {/* Middle: QLVB-style Breadcrumb with Module Icon Box */}
      <div className="hidden lg:flex flex-1 items-center justify-start min-w-0 px-4 overflow-hidden">
        {activePage && (
          <div className="flex items-center gap-2.5 text-sm text-secondary min-w-0 truncate">
            <button
              type="button"
              onClick={isScrolled ? onScrollToTop : () => onNavigate?.(activeModule?.defaultPage || 'dashboard')}
              className="w-8 h-8 rounded-xl bg-primary-subtle text-primary flex items-center justify-center text-xs shrink-0 hover:opacity-85 transition-opacity cursor-pointer"
              title={isScrolled ? pageTitle : moduleLabel || pageTitle}
            >
              <i className={`fa-solid ${activeIcon}`} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('dashboard')}
              className="hover:text-primary font-medium cursor-pointer shrink-0"
            >
              {t('navigation.dashboard')}
            </button>
            {activeModule && activePage !== 'dashboard' && moduleLabel && moduleLabel !== pageTitle && (
              <>
                <i className="fa-solid fa-angle-right text-xs text-muted shrink-0" />
                <button
                  type="button"
                  onClick={() => onNavigate?.(activeModule.defaultPage)}
                  className="hover:text-primary font-medium truncate cursor-pointer"
                >
                  {moduleLabel}
                </button>
              </>
            )}
            {activePage !== 'dashboard' && (
              <>
                <i className="fa-solid fa-angle-right text-xs text-muted shrink-0" />
                <button
                  type="button"
                  onClick={onScrollToTop}
                  className="font-bold text-main hover:text-primary truncate cursor-pointer"
                >
                  {pageTitle}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Right: Notifications, Theme, Language, User */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <NotificationStreams />
        <ThemeSelector
          currentTheme={currentTheme}
          onSelectTheme={onSelectTheme}
          onToggleTheme={onToggleTheme}
        />
        <LanguageSwitcher />
        <UserDropdown onNavigate={onNavigate} />
      </div>
    </header>
  );
}
