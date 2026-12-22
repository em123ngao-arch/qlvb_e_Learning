import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import apiClient, { ApiError } from '@lib/apiClient';
import { Button } from '@components/common/Button';

export default function PasswordChangePage() {
  const { t } = useTranslation();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword !== confirmPassword) {
      setError(t('profile.passwordMismatch'));
      return;
    }
    setIsLoading(true);
    try {
      await apiClient.post('/api/auth/change-password/', {
        old_password: oldPassword,
        new_password: newPassword,
      });
      setSuccess(t('profile.passwordChanged'));
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.data?.detail || err.message);
      } else {
        setError(t('common.networkError'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl animate-fade-in">
      <div className="bg-surface border border-border rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
          <i className="fa-solid fa-key text-warning" />
          {t('profile.changePasswordTitle')}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-2xl p-6 space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="p-3 rounded-xl bg-success-subtle border border-success-border text-success text-sm">
            {success}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-secondary mb-1.5">{t('profile.oldPassword')}</label>
          <input
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            required
            className="w-full px-3.5 py-2 text-sm text-main"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-secondary mb-1.5">{t('profile.newPassword')}</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            className="w-full px-3.5 py-2 text-sm text-main"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-secondary mb-1.5">{t('profile.confirmPassword')}</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            className="w-full px-3.5 py-2 text-sm text-main"
          />
        </div>

        <Button type="submit" variant="primary" isLoading={isLoading}>
          {t('profile.submitPassword')}
        </Button>
      </form>
    </div>
  );
}
