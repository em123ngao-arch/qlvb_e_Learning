import { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { ThemeMode } from '@app-types/theme';

export default function SettingsPage() {
  const { t, currentLang, setLanguage } = useTranslation();
  const [theme, setTheme] = useState<ThemeMode>(() =>
    localStorage.getItem('elearning_theme') === 'dark' ? 'dark' : 'light'
  );

  const applyTheme = (mode: ThemeMode) => {
    setTheme(mode);
    document.documentElement.setAttribute('data-theme', mode);
    localStorage.setItem('elearning_theme', mode);
  };

  return (
    <div className="space-y-6 max-w-3xl animate-fade-in">
      <div className="bg-surface border border-border rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
          <i className="fa-solid fa-sliders text-primary" />
          {t('settings.title')}
        </h1>
        <p className="text-sm text-secondary mt-1">{t('settings.subtitle')}</p>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-main">{t('settings.themeSection')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => applyTheme('light')}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              theme === 'light' ? 'border-primary bg-primary-subtle' : 'border-border bg-surface-elevated'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-main">
              <i className="fa-solid fa-sun text-warning" />
              {t('settings.lightTitle')}
            </div>
            <p className="text-xs text-secondary mt-1">{t('settings.lightDesc')}</p>
          </button>
          <button
            type="button"
            onClick={() => applyTheme('dark')}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              theme === 'dark' ? 'border-primary bg-primary-subtle' : 'border-border bg-surface-elevated'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-main">
              <i className="fa-solid fa-moon text-primary" />
              {t('settings.darkTitle')}
            </div>
            <p className="text-xs text-secondary mt-1">{t('settings.darkDesc')}</p>
          </button>
        </div>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-main">{t('settings.langSection')}</h2>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setLanguage('vi')}
            className={`px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
              currentLang === 'vi' ? 'border-primary bg-primary text-white' : 'border-border bg-surface-elevated text-main'
            }`}
          >
            Tiếng Việt
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
              currentLang === 'en' ? 'border-primary bg-primary text-white' : 'border-border bg-surface-elevated text-main'
            }`}
          >
            English
          </button>
        </div>
      </div>
    </div>
  );
}
