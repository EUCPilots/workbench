import { useState, useEffect } from 'react';
import { FluentProvider } from '@fluentui/react-components';
import { evergreenLightTheme, evergreenDarkTheme, chromeColors } from '../theme/fluentTheme';
import AppsPage from './AppsPage';

interface FluentAppProps {
  base: string;
}

export default function FluentApp({ base }: FluentAppProps) {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return saved === 'dark' || (!saved && prefersDark);
  });

  useEffect(() => {
    function handler(e: Event) {
      setIsDark((e as CustomEvent<{ dark: boolean }>).detail.dark);
    }
    window.addEventListener('theme-change', handler);
    return () => window.removeEventListener('theme-change', handler);
  }, []);

  // Keep browser/PWA chrome in sync with the in-app theme, including manual overrides
  useEffect(() => {
    const color = isDark ? chromeColors.dark : chromeColors.light;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', color));
  }, [isDark]);

  return (
    <FluentProvider
      theme={isDark ? evergreenDarkTheme : evergreenLightTheme}
      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}
    >
      <AppsPage base={base} />
    </FluentProvider>
  );
}
