import { Logo } from '@components/common/Logo';
import { useTranslation } from '@i18n/translate';

export default function AppFooter() {
  const { t } = useTranslation();

  return (
    <footer className="app-footer px-6 py-3 border-t border-border-subtle bg-surface text-xs text-muted flex flex-wrap justify-between items-center gap-3 select-none">
      <div className="flex items-center gap-2.5">
        <Logo size="xs" className="opacity-75" />
        <strong className="text-main">{t('app.name')}</strong>
      </div>
      <div>
        <span>{t('footer.copyright', { year: String(new Date().getFullYear()) })}</span>
      </div>
    </footer>
  );
}
