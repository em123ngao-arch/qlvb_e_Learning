import { useTranslation } from '@i18n/translate';
import { Badge } from '@components/common/Badge';

export default function CoursesPlaceholderPage() {
  const { t } = useTranslation();

  const cards = [
    { icon: 'fa-folder-tree', title: t('courses.card1Title'), desc: t('courses.card1Desc'), accent: 'bg-primary-subtle text-primary' },
    { icon: 'fa-circle-play', title: t('courses.card2Title'), desc: t('courses.card2Desc'), accent: 'bg-purple-subtle text-purple' },
    { icon: 'fa-user-shield', title: t('courses.card3Title'), desc: t('courses.card3Desc'), accent: 'bg-success-subtle text-success' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-surface border border-border rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
              <i className="fa-solid fa-graduation-cap text-primary" />
              {t('courses.title')}
            </h1>
            <Badge variant="info">{t('courses.badge')}</Badge>
          </div>
          <p className="text-sm text-secondary mt-1">{t('courses.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div key={card.title} className="bg-surface border border-border rounded-2xl p-6 space-y-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl ${card.accent}`}>
              <i className={`fa-solid ${card.icon}`} />
            </div>
            <h2 className="text-lg font-bold text-main">{card.title}</h2>
            <p className="text-sm text-secondary leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
