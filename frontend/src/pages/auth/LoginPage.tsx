import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@i18n/translate';
import { Logo } from '@components/common/Logo';
import { Button } from '@components/common/Button';
import LanguageSwitcher from '@components/layout/LanguageSwitcher';
import authService from '@lib/authService';
import { ApiError } from '@lib/apiClient';
import { resetPermissionsCache } from '@lib/permissions';

export default function LoginPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError(t('auth.invalidCredentials'));
      return;
    }
    setIsLoading(true);
    try {
      await authService.login({ username, password });
      resetPermissionsCache();
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.data?.error || err.data?.detail || t('auth.invalidCredentials'));
      } else {
        setError(t('auth.networkError'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-canvas flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="fixed top-4 right-4 z-20">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-5xl bg-surface border border-border rounded-3xl shadow-lg overflow-hidden grid grid-cols-1 lg:grid-cols-2 animate-fade-in">
        {/* Left Banner */}
        <div className="bg-gradient-to-br from-primary to-blue-700 text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5 bg-white/15 backdrop-blur-sm px-3.5 py-2 rounded-xl border border-white/20">
              <i className="fa-solid fa-graduation-cap text-lg" />
              <span className="font-bold text-sm tracking-wide">ITC E-Learning</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              {t('auth.bannerTitle')}
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              {t('auth.bannerDesc')}
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-2.5 border border-white/10">
              <i className="fa-solid fa-sitemap text-blue-200" />
              <span>{t('auth.feature1')}</span>
            </div>
            <div className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-2.5 border border-white/10">
              <i className="fa-solid fa-user-shield text-blue-200" />
              <span>{t('auth.feature2')}</span>
            </div>
            <div className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-2.5 border border-white/10">
              <i className="fa-solid fa-wand-magic-sparkles text-blue-200" />
              <span>{t('auth.feature3')}</span>
            </div>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-7">
            <Logo size="lg" className="mb-4" />
            <h2 className="text-2xl font-bold text-main">{t('auth.title')}</h2>
            <p className="text-sm text-secondary mt-1">{t('auth.subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="p-3.5 rounded-xl bg-danger-subtle border border-danger-border text-danger text-sm flex items-center gap-2.5">
                <i className="fa-solid fa-circle-exclamation shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-username" className="block text-sm font-semibold text-secondary mb-1.5">
                {t('auth.usernameLabel')}
              </label>
              <div className="relative">
                <i className="fa-solid fa-user absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('auth.usernamePlaceholder')}
                  className="w-full pl-10 pr-4 py-2.5 text-sm text-main"
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-secondary mb-1.5">
                {t('auth.passwordLabel')}
              </label>
              <div className="relative">
                <i className="fa-solid fa-lock absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  className="w-full pl-10 pr-10 py-2.5 text-sm text-main"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Hiện/Ẩn mật khẩu"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-main cursor-pointer"
                >
                  <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`} />
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" isLoading={isLoading} className="w-full mt-2">
              {isLoading ? t('auth.submitting') : t('auth.submit')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
