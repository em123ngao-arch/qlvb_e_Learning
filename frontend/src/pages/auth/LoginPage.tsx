import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@i18n/translate';
import authService from '@lib/authService';
import { ApiError } from '@lib/apiClient';
import { resetPermissionsCache } from '@lib/permissions';

export default function LoginPage() {
  const navigate = useNavigate();
  const { t, currentLang, setLanguage } = useTranslation();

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
    <div className="login-clean-page min-h-screen w-full flex flex-col justify-between p-5 sm:p-6 overflow-y-auto">
      {/* Top-right compact language switcher */}
      <div className="flex items-center justify-end">
        <div
          className="login-lang-switch inline-flex items-center rounded-lg p-0.5 text-xs font-semibold"
          role="group"
          aria-label="Language switcher"
        >
          <button
            type="button"
            onClick={() => setLanguage('vi')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              currentLang === 'vi' ? 'login-lang-active' : 'login-lang-idle'
            }`}
          >
            VI
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              currentLang === 'en' ? 'login-lang-active' : 'login-lang-idle'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Centered Minimalist Card */}
      <div className="flex-1 flex items-center justify-center py-8">
        <div className="login-clean-card w-full max-w-[400px] rounded-xl p-7 sm:p-8 space-y-6 animate-fade-in">
          {/* Brand + Heading */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="login-brand-mark w-9 h-9 rounded-lg flex items-center justify-center shrink-0">
                <i className="fa-solid fa-graduation-cap text-base" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-bold tracking-tight text-main">ITC E-Learning</p>
                <p className="text-xs text-muted">{t('auth.orgShortName')}</p>
              </div>
            </div>

            <div className="pt-1 space-y-1">
              <h1 className="text-xl font-bold tracking-tight text-main">{t('auth.title')}</h1>
              <p className="text-xs text-muted">{t('auth.subtitle')}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-danger-subtle border border-danger-border text-danger text-xs flex items-center gap-2"
              >
                <i className="fa-solid fa-circle-exclamation shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="login-username" className="block text-xs font-semibold text-secondary">
                {t('auth.usernameLabel')}
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('auth.usernamePlaceholder')}
                className="login-clean-input w-full px-3.5 py-2.5 text-sm text-main"
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-secondary">
                {t('auth.passwordLabel')}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  className="login-clean-input w-full pl-3.5 pr-10 py-2.5 text-sm text-main"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-main cursor-pointer"
                >
                  <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="login-clean-submit w-full mt-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading && <i className="fa-solid fa-circle-notch fa-spin text-xs" />}
              <span>{isLoading ? t('auth.submitting') : t('auth.submit')}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Minimal single-line copyright */}
      <p className="text-center text-xs text-muted">
        {t('footer.copyright', { year: String(new Date().getFullYear()) })}
      </p>
    </div>
  );
}
