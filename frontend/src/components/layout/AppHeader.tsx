import { Logo } from '@components/common/Logo';
import { useTranslation } from '@i18n/translate';
import { MAIN_MODULES } from '@lib/constants';
import { ActivePageId } from '@app-types/navigation';
import { ThemeMode } from '@app-types/theme';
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
  const pageTitle = activePage ? t(`pages.${activePage}.title`) : t('navigation.dashboard');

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

      {/* Middle: Compact Breadcrumb when scrolled */}
      <div className="hidden lg:flex flex-1 items-center justify-start min-w-0 px-4 overflow-hidden">
        {isScrolled && activePage && (
          <div className="flex items-center gap-2 text-sm text-secondary animate-fade-in truncate">
            <button
              type="button"
              onClick={() => onNavigate?.('dashboard')}
              className="hover:text-primary font-medium cursor-pointer"
            >
              {t('navigation.dashboard')}
            </button>
            {activeModule && activePage !== 'dashboard' && (
              <>
                <i className="fa-solid fa-angle-right text-xs text-muted" />
                <span className="truncate">{activeModule.label}</span>
              </>
            )}
            {activePage !== 'dashboard' && (
              <>
                <i className="fa-solid fa-angle-right text-xs text-muted" />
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

      {/* Right: Theme, Language, User */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
