import { useEffect, useState } from 'react';
import AppRouter from './router';
import { ThemeMode } from '@app-types/theme';
import '@styles/global.css';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('elearning_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-ui-style', 'modern');
    localStorage.setItem('elearning_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleSelectTheme = (newTheme: ThemeMode) => {
    setTheme(newTheme === 'light' ? 'light' : 'dark');
  };

  return (
    <AppRouter
      currentTheme={theme}
      onSelectTheme={handleSelectTheme}
      onToggleTheme={handleToggleTheme}
    />
  );
}
