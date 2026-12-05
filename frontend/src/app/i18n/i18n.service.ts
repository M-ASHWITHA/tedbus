import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { url } from '../config';
import { TRANSLATIONS } from './translations';

// The languages the app can show. `name` is written in that language itself.
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'te', name: 'తెలుగు' },
  { code: 'ta', name: 'தமிழ்' },
];
export const DEFAULT_LANGUAGE = 'en';
const STORAGE_KEY = 'tedbus_lang';
const PENDING_KEY = 'tedbus_lang_pending';

@Injectable({
  providedIn: 'root'
})
export class I18nService {
  /** the language code the app is showing right now */
  lang$ = new BehaviorSubject<string>(DEFAULT_LANGUAGE);

  /** lets plain TypeScript code (alerts, error texts) use tr('...') without injecting the service */
  static instance: I18nService | null = null;

  private api: string = url + 'api/notifications/preferences';

  constructor(private http: HttpClient) {
    I18nService.instance = this;
    this.lang$.next(this.firstLanguage());
    this.apply(this.lang);
    this.loadFromAccount();
  }

  get lang(): string { return this.lang$.value; }
  get languages() { return LANGUAGES; }

  /** what language should we start with? saved choice, else the browser's language, else English */
  private firstLanguage(): string {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && this.isSupported(saved)) return saved;
      const browser = (navigator.language || '').slice(0, 2).toLowerCase();
      if (this.isSupported(browser)) return browser;
    } catch {}
    return DEFAULT_LANGUAGE;
  }

  private isSupported(code: string): boolean {
    return LANGUAGES.some((l) => l.code === code);
  }

  private get token(): string {
    try {
      const raw = sessionStorage.getItem('Loggedinuser');
      return raw ? (JSON.parse(raw).token || '') : '';
    } catch {
      return '';
    }
  }

  private options() {
    return { headers: new HttpHeaders({ Authorization: 'Bearer ' + this.token }) };
  }

  /** the user picked a language: show it at once (no reload), remember it, save it to their account */
  setLang(code: string): void {
    if (!this.isSupported(code)) code = DEFAULT_LANGUAGE;
    this.lang$.next(code);
    this.apply(code);
    try { localStorage.setItem(STORAGE_KEY, code); } catch {}
    if (this.token) {
      this.saveToAccount(code);
    } else {
      // not signed in yet: remember to save it to the account after the next sign-in
      try { localStorage.setItem(PENDING_KEY, '1'); } catch {}
    }
  }

  private apply(code: string): void {
    try { document.documentElement.lang = code; } catch {}
  }

  private saveToAccount(code: string): void {
    this.http.put(this.api, { language: code }, this.options()).subscribe({
      next: () => { try { localStorage.removeItem(PENDING_KEY); } catch {} },
      error: () => {},   // not a problem: the choice is still kept in this browser
    });
  }

  /** signed in: bring the account's saved language here (so it follows the user to any device) */
  private loadFromAccount(): void {
    if (!this.token) return;
    let pending = false;
    try { pending = localStorage.getItem(PENDING_KEY) === '1'; } catch {}
    if (pending) {
      this.saveToAccount(this.lang);   // they chose a language before signing in: keep that choice
      return;
    }
    this.http.get<any>(this.api, this.options()).subscribe({
      next: (p) => {
        if (p && p.language && this.isSupported(p.language) && p.language !== this.lang) {
          this.lang$.next(p.language);
          this.apply(p.language);
          try { localStorage.setItem(STORAGE_KEY, p.language); } catch {}
        }
      },
      error: () => {},
    });
  }

  /**
   * Translate one text.
   *  - looks in the chosen language first
   *  - if that translation is missing, falls back to English
   *  - {name} placeholders are filled from `params`
   */
  t(key: string, params?: { [name: string]: any }): string {
    if (key === null || key === undefined) return '';
    const text = String(key);
    const trimmed = text.trim();
    const lookup = (code: string): string | undefined => {
      const table = TRANSLATIONS[code];
      return table ? (table[text] !== undefined ? table[text] : table[trimmed]) : undefined;
    };
    let result = lookup(this.lang);
    if (result === undefined) result = lookup(DEFAULT_LANGUAGE);   // fallback language
    if (result === undefined) result = text;                        // last fallback: the text itself
    if (params) {
      Object.keys(params).forEach((name) => {
        result = (result as string).split('{' + name + '}').join(String(params[name]));
      });
    }
    return result as string;
  }

  /** format a date in the chosen language (uses the browser's built-in Intl) */
  formatDate(value: any, style: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    let options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };
    if (style === 'mediumDate') options = { dateStyle: 'medium' };
    if (style === 'shortTime') options = { timeStyle: 'short' };
    try {
      return new Intl.DateTimeFormat(this.lang, options).format(date);
    } catch {
      return date.toLocaleString();
    }
  }
}

/** use in TypeScript code: tr('Please sign in first') */
export function tr(key: string, params?: { [name: string]: any }): string {
  return I18nService.instance ? I18nService.instance.t(key, params) : key;
}
