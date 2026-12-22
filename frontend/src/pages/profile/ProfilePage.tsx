import { useEffect, useState } from 'react';
import { useTranslation } from '@i18n/translate';
import apiClient from '@lib/apiClient';
import { Badge } from '@components/common/Badge';

interface ProfileData {
  username: string;
  email: string;
  fullName: string;
  department: string;
  position: string;
  phone: string;
  birthday: string | null;
  role: string;
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const [user, setUser] = useState<ProfileData | null>(null);

  useEffect(() => {
    apiClient.get<{ user: ProfileData }>('/api/auth/profile/').then((res) => setUser(res.user)).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-3xl animate-fade-in">
      <div className="bg-surface border border-border rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
          <i className="fa-solid fa-id-card text-primary" />
          {t('profile.title')}
        </h1>
        <p className="text-sm text-secondary mt-1">{t('profile.subtitle')}</p>
      </div>

      {user && (
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-primary to-info text-white flex items-center justify-center text-xl font-bold">
              {(user.fullName || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-main">{user.fullName}</h2>
              <p className="text-sm text-secondary">@{user.username} • {user.email}</p>
              <div className="mt-1.5 flex gap-2">
                <Badge variant="primary">{user.department}</Badge>
                <Badge variant="info">{user.position}</Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
            <div>
              <span className="text-xs font-semibold text-muted uppercase">{t('employees.fields.phone')}</span>
              <p className="text-sm font-medium text-main mt-1">{user.phone || '—'}</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-muted uppercase">{t('employees.fields.birthday')}</span>
              <p className="text-sm font-medium text-main mt-1 font-mono">{user.birthday || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
