import React, { useState, useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntdApp } from 'antd';
import { customTheme } from './styles/theme';
import { AppRoutes } from './routes';
import { antdLocales } from './i18n';
import i18n from './i18n';
import type { LocaleKey } from './i18n/types';

import { AuthProvider } from './providers/auth-provider';

export const App: React.FC = () => {
  const [currentLang, setCurrentLang] = useState<LocaleKey>(
    () => (i18n.language?.startsWith('en') ? 'en' : 'vi') as LocaleKey,
  );

  useEffect(() => {
    const handleLangChange = (lng: string) => {
      setCurrentLang((lng.startsWith('en') ? 'en' : 'vi') as LocaleKey);
    };
    i18n.on('languageChanged', handleLangChange);
    return () => {
      i18n.off('languageChanged', handleLangChange);
    };
  }, []);

  return (
    <ConfigProvider theme={customTheme} locale={antdLocales[currentLang] || antdLocales.vi}>
      <AntdApp>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </AntdApp>
    </ConfigProvider>
  );
};

export default App;
