import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActivePageId } from '@app-types/navigation';
import { useTranslation } from '@i18n/translate';
import authService from '@lib/authService';

interface UserDropdownProps {
  onNavigate?: (pageId: ActivePageId) => void;
}

export default function UserDropdown({ onNavigate }: UserDropdownProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const session = authService.getSession();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const fullName = session?.fullName || session?.username || 'User';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const handleGo = (pageId: ActivePageId) => {
    setOpen(false);
    onNavigate?.(pageId);
  };

  const handleLogout = async () => {
    setOpen(false);
    await authService.logout();
    navigate('/login', { replace: true });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl hover:bg-surface-hover transition-colors cursor-pointer"
      >
        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-primary to-info text-white flex items-center justify-center text-xs font-bold shadow-sm shrink-0">
          {initials}
        </div>
        <div className="hidden md:flex flex-col text-left leading-tight">
          <span className="text-xs font-bold text-main truncate max-w-[140px]">{fullName}</span>
          <span className="text-xs text-muted truncate max-w-[140px]">{session?.roleTitle || 'CBNV'}</span>
        </div>
        <i className="fa-solid fa-chevron-down text-xs text-muted hidden sm:inline" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 bg-surface border border-border rounded-2xl shadow-lg p-2 z-50 animate-fade-in">
          <div className="px-3 py-2 border-b border-border mb-1">
            <p className="text-sm font-bold text-main truncate">{fullName}</p>
            <p className="text-xs text-secondary truncate">@{session?.username} • {session?.department || 'ITC'}</p>
          </div>
          <button
            type="button"
            onClick={() => handleGo('profile')}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-main hover:bg-surface-hover rounded-xl transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-id-card text-primary w-4 text-center" />
            {t('header.profile')}
          </button>
          <button
            type="button"
            onClick={() => handleGo('password')}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-main hover:bg-surface-hover rounded-xl transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-key text-warning w-4 text-center" />
            {t('header.changePassword')}
          </button>
          <button
            type="button"
            onClick={() => handleGo('settings')}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-main hover:bg-surface-hover rounded-xl transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-sliders text-secondary w-4 text-center" />
            {t('header.settings')}
          </button>
          <div className="my-1 border-t border-border" />
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-danger hover:bg-danger-subtle rounded-xl transition-colors cursor-pointer font-semibold"
          >
            <i className="fa-solid fa-right-from-bracket w-4 text-center" />
            {t('header.logout')}
          </button>
        </div>
      )}
    </div>
  );
}
