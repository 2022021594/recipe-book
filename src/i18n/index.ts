import { getLocales } from 'expo-localization';

import type { I18n } from '@/content/schema';
import type { Language } from '@/state/store';

import ja from './ja.json';
import ko from './ko.json';

export type MessageKey = keyof typeof ko;

const messages: Record<Language, Record<MessageKey, string>> = { ko, ja };

export function resolveLanguage(chosen: Language | null): Language {
  return chosen ?? (getLocales()[0]?.languageCode === 'ja' ? 'ja' : 'ko');
}

export function getTranslator(language: Language) {
  return (key: MessageKey, values: Record<string, string | number> = {}) =>
    messages[language][key].replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));
}

export type Translator = ReturnType<typeof getTranslator>;

/** 콘텐츠 문구. 번역이 없으면 한국어를 보여 준다. */
export function localize(text: I18n, language: Language): string {
  return text[language] ?? text.ko;
}
