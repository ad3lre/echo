import { createContext, useContext, useMemo, type ReactNode } from 'react';
import {
  DICTIONARIES,
  formatChrome,
  localeFromLanguage,
  type ChromeDict,
  type LocaleId,
} from './dictionaries';

type I18nValue = {
  locale: LocaleId;
  t: ChromeDict;
  format: (template: string, vars: Record<string, string>) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  language,
  children,
}: {
  language: string;
  children: ReactNode;
}) {
  const value = useMemo<I18nValue>(() => {
    const locale = localeFromLanguage(language);
    return {
      locale,
      t: DICTIONARIES[locale],
      format: formatChrome,
    };
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    const locale: LocaleId = 'en';
    return {
      locale,
      t: DICTIONARIES.en,
      format: formatChrome,
    };
  }
  return ctx;
}
