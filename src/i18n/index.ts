import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import pt from './pt.json';
import en from './en.json';

export type Lang = 'pt' | 'en';
const STORAGE_KEY = 'cmi.lang';

function isLang(value: unknown): value is Lang {
  return value === 'pt' || value === 'en';
}

/** Ordem: ?lang= na URL, escolha salva, idioma do navegador (português → pt, outro → en). */
function detectInitialLang(): Lang {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (isLang(fromUrl)) return fromUrl;
  const saved = localStorage.getItem(STORAGE_KEY);
  if (isLang(saved)) return saved;
  return navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

function applyHtmlLang(lang: Lang) {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
}

const initial = detectInitialLang();
localStorage.setItem(STORAGE_KEY, initial);
applyHtmlLang(initial);

void i18n.use(initReactI18next).init({
  resources: { pt: { translation: pt }, en: { translation: en } },
  lng: initial,
  fallbackLng: 'pt',
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on('languageChanged', (lng) => {
  if (isLang(lng)) {
    localStorage.setItem(STORAGE_KEY, lng);
    applyHtmlLang(lng);
  }
});

export function currentLang(): Lang {
  return isLang(i18n.language) ? i18n.language : 'pt';
}

/** Escolhe a coluna _pt ou _en de um registro vindo do banco. */
export function pick<T extends Record<string, unknown>>(row: T, field: string, lang: Lang): string {
  const value = row[`${field}_${lang}`] ?? row[`${field}_pt`];
  return typeof value === 'string' ? value : '';
}

export default i18n;
