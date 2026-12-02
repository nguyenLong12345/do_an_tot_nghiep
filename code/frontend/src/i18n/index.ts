import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import 'dayjs/locale/en';
import viVN from 'antd/locale/vi_VN';
import enUS from 'antd/locale/en_US';

import { vi } from './locales/vi';
import { en } from './locales/en';
import type { LocaleKey } from './types';

export const antdLocales: Record<LocaleKey, typeof viVN> = {
  vi: viVN,
  en: enUS,
};

const savedLanguage = (localStorage.getItem('app_language') as LocaleKey) || 'vi';

// Thiết lập locale ban đầu cho dayjs
dayjs.locale(savedLanguage === 'en' ? 'en' : 'vi');

i18n
  .use(initReactI18next)
  .init({
    resources: {
      vi: { translation: vi },
      en: { translation: en },
    },
    lng: savedLanguage,
    fallbackLng: 'vi',
    interpolation: {
      escapeValue: false,
    },
  });

i18n.on('languageChanged', (lng: string) => {
  const normalized = (lng.startsWith('en') ? 'en' : 'vi') as LocaleKey;
  localStorage.setItem('app_language', normalized);
  dayjs.locale(normalized === 'en' ? 'en' : 'vi');
});

export const changeAppLanguage = async (lng: LocaleKey): Promise<void> => {
  await i18n.changeLanguage(lng);
  localStorage.setItem('app_language', lng);
  dayjs.locale(lng === 'en' ? 'en' : 'vi');
};

export default i18n;
