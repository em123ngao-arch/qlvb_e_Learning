import { useTranslation } from '@i18n/translate';

export default function LanguageSwitcher() {
  const { currentLang, setLanguage } = useTranslation();
  const next = currentLang === 'vi' ? 'en' : 'vi';

  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      title={currentLang === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
      className="h-9 px-2.5 rounded-xl border border-border bg-surface text-xs font-bold text-main hover:border-primary hover:text-primary transition-colors cursor-pointer flex items-center gap-1.5"
    >
      <i className="fa-solid fa-globe text-primary" />
      <span>{currentLang.toUpperCase()}</span>
    </button>
  );
}
