import { en } from './en';
import { ru } from './ru';

export type Lang = 'en' | 'ru';
export type Key = keyof typeof en;

const dict: Record<Lang, Record<Key, string>> = { en, ru };

let currentLang: Lang = 'en';

export function setLang(lang: Lang) {
  currentLang = lang;
  try { localStorage.setItem('bench.lang', lang); } catch { /* not kept */ }
}

export function getLang(): Lang {
  try {
    const s = localStorage.getItem('bench.lang');
    if (s === 'en' || s === 'ru') return s;
  } catch { /* ignore */ }
  return currentLang;
}

export function t(key: Key, vars?: Record<string, string | number>): string {
  let s: string = dict[currentLang][key] ?? dict.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  return s;
}

currentLang = getLang();