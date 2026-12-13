export type Locale = 'ja' | 'en';

export interface LocalizedText {
  ja: string;
  en: string;
}

export type ServiceLine = 'engineering' | 'security' | 'ai-web';

export function t(text: LocalizedText, locale: Locale): string {
  return locale === 'ja' ? text.ja : text.en;
}
