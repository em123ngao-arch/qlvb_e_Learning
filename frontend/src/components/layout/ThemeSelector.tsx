import { ThemeMode } from '@app-types/theme';
import { useTranslation } from '@i18n/translate';

interface ThemeSelectorProps {
  currentTheme: ThemeMode;
  onToggleTheme?: () => void;
  onSelectTheme: (theme: ThemeMode) => void;
}

export default function ThemeSelector({ currentTheme, onToggleTheme, onSelectTheme }: ThemeSelectorProps) {
  const { t } = useTranslation();
  const isDark = currentTheme === 'dark';

  const handleClick = () => {
    if (onToggleTheme) onToggleTheme();
    else onSelectTheme(isDark ? 'light' : 'dark');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={isDark ? t('header.themeLight') : t('header.themeDark')}
      aria-label={isDark ? t('header.themeLight') : t('header.themeDark')}
      className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-hover transition-colors cursor-pointer"
    >
      <i className={`fa-solid ${isDark ? 'fa-sun text-warning' : 'fa-moon'} text-base`} />
    </button>
  );
}
