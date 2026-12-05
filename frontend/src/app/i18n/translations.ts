import { EN } from './en';
import { HI } from './hi';
import { TE } from './te';
import { TA } from './ta';

// All translations, by language code.
// To add a language: create a file like hi.ts, add it here, and add it to LANGUAGES in i18n.service.ts.
export const TRANSLATIONS: { [lang: string]: { [key: string]: string } } = {
  en: EN,
  hi: HI,
  te: TE,
  ta: TA,
};
