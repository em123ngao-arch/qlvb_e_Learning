import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import AppSidebar from '@components/layout/AppSidebar';
import AppHeader from '@components/layout/AppHeader';
import AppFooter from '@components/layout/AppFooter';
import { ActivePageId } from '@app-types/navigation';
import { ThemeMode } from '@app-types/theme';
import { pageIdToPath, pathToPageId } from '@lib/routes';

interface MainLayoutProps {
  children?: React.ReactNode;
  currentTheme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onToggleTheme?: () => void;
}

const SIDEBAR_PINNED_KEY = 'elearning_sidebar_pinned_v2';
const SIDEBAR_OPEN_KEY = 'elearning_sidebar_open_v2';

function getInitialDesktopPin(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(SIDEBAR_PINNED_KEY);
  if (saved !== null) return saved === 'true';
  return window.innerWidth >= 1024;
}

function getInitialSidebarOpen(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(SIDEBAR_OPEN_KEY);
  if (saved !== null) return saved === 'true';
  return window.innerWidth >= 1024;
}

export default function MainLayout({
  children,
  currentTheme,
  onSelectTheme,
  onToggleTheme,
}: MainLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentActivePage = pathToPageId(location.pathname);

  const handleNavigate = (pageId: ActivePageId) => {
    navigate(pageIdToPath(pageId));
  };

  const [isSidebarPinned, setIsSidebarPinned] = useState<boolean>(getInitialDesktopPin);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(getInitialSidebarOpen);
  const [isSidebarHovered, setIsSidebarHovered] = useState<boolean>(false);
  const hoverLeaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTogglePinSidebar = () => {
    setIsSidebarPinned((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_PINNED_KEY, String(next));
      if (next) {
        setIsSidebarOpen(true);
        localStorage.setItem(SIDEBAR_OPEN_KEY, 'true');
      }
      return next;
    });
  };

  const handleCloseSidebar = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024 && isSidebarPinned) return;
    setIsSidebarOpen(false);
    setIsSidebarHovered(false);
    localStorage.setItem(SIDEBAR_OPEN_KEY, 'false');
  }, [isSidebarPinned]);

  const handleCollapseSidebar = () => {
    setIsSidebarPinned(false);
    localStorage.setItem(SIDEBAR_PINNED_KEY, 'false');
    setIsSidebarOpen(false);
    setIsSidebarHovered(false);
    localStorage.setItem(SIDEBAR_OPEN_KEY, 'false');
  };

  const handleItemNavigate = (pageId: ActivePageId) => {
    handleNavigate(pageId);
    setIsSidebarHovered(false);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      handleCloseSidebar();
    } else if (!isSidebarPinned) {
      setIsSidebarOpen(false);
      localStorage.setItem(SIDEBAR_OPEN_KEY, 'false');
    }
  };

  useEffect(() => {
    return () => {
      if (hoverLeaveTimerRef.current) {
        clearTimeout(hoverLeaveTimerRef.current);
      }
    };
  }, []);

  const isEffectiveSidebarOpen = isSidebarPinned || isSidebarOpen || isSidebarHovered;

  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const sc = document.querySelector('.page-viewport');
    if (sc) sc.scrollTop = 0;
    const onScroll = () => {
      const y = (sc ? sc.scrollTop : 0) || window.scrollY || 0;
      setIsScrolled((prev) => (!prev ? y > 80 : y >= 20));
    };
    sc?.addEventListener('scroll', onScroll, { passive: true });
    return () => sc?.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const handleScrollToTop = () => {
    document.querySelector('.page-viewport')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell w-screen h-screen overflow-hidden flex relative bg-app">
      {isEffectiveSidebarOpen && typeof window !== 'undefined' && window.innerWidth < 1024 && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[1100] cursor-pointer"
          onClick={handleCloseSidebar}
          aria-label="Đóng menu"
        />
      )}

      <div
        className={`sidebar-slide-wrapper fixed inset-y-0 left-0 z-[1200] h-full bg-surface-elevated border-r border-subtle ${
          isEffectiveSidebarOpen
            ? 'w-[248px] translate-x-0 pointer-events-auto shadow-2xl lg:shadow-none'
            : 'max-lg:-translate-x-full max-lg:pointer-events-none lg:w-[72px] lg:translate-x-0 lg:pointer-events-auto'
        }`}
        style={{ transition: 'width 160ms cubic-bezier(0.4, 0, 0.2, 1), transform 160ms cubic-bezier(0.4, 0, 0.2, 1)' }}
        onMouseEnter={() => {
          if (window.innerWidth < 1024) return;
          if (hoverLeaveTimerRef.current) clearTimeout(hoverLeaveTimerRef.current);
          setIsSidebarHovered(true);
        }}
        onMouseLeave={() => {
          if (window.innerWidth < 1024) return;
          hoverLeaveTimerRef.current = setTimeout(() => setIsSidebarHovered(false), 60);
        }}
      >
        <AppSidebar
          onCloseMobile={handleCloseSidebar}
          onCollapse={handleCollapseSidebar}
          activePage={currentActivePage}
          onNavigate={handleItemNavigate}
          isCollapsed={!isEffectiveSidebarOpen}
          onExpandSidebar={() => {
            setIsSidebarOpen(true);
            localStorage.setItem(SIDEBAR_OPEN_KEY, 'true');
          }}
          isPinned={isSidebarPinned}
          onTogglePin={handleTogglePinSidebar}
        />
      </div>

      <div
        className={`main-container flex-1 min-w-0 flex flex-col h-full overflow-hidden w-full ${
          isSidebarPinned && isEffectiveSidebarOpen ? 'lg:pl-[248px]' : 'lg:pl-[72px] pl-0'
        }`}
        style={{ transition: 'padding-left 160ms cubic-bezier(0.4, 0, 0.2, 1)' }}
      >
        <AppHeader
          currentTheme={currentTheme}
          onSelectTheme={onSelectTheme}
          onToggleTheme={onToggleTheme}
          isSidebarOpen={isEffectiveSidebarOpen}
          onToggleSidebar={() => {
            setIsSidebarOpen((p) => {
              const next = !p;
              localStorage.setItem(SIDEBAR_OPEN_KEY, String(next));
              return next;
            });
          }}
          onNavigate={handleNavigate}
          activePage={currentActivePage}
          isScrolled={isScrolled}
          onScrollToTop={handleScrollToTop}
        />

        <main className="page-viewport flex-1 flex flex-col bg-app overflow-y-auto overflow-x-hidden">
          <div className="page-content-wrapper flex-1 w-full mx-auto p-4 sm:p-6 max-w-[1600px]">
            {children || <Outlet />}
          </div>
          <AppFooter />
        </main>
      </div>
    </div>
  );
}
