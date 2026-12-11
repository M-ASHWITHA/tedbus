import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { url } from '../config';

export type Theme = 'light' | 'dark';
export const DEFAULT_THEME: Theme = 'light';   // used when nothing is saved and the device has no preference
const STORAGE_KEY = 'tedbus_theme';
const PENDING_KEY = 'tedbus_theme_pending';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  /** the theme the app is showing right now */
  theme$ = new BehaviorSubject<Theme>(DEFAULT_THEME);

  private api: string = url + 'api/notifications/preferences';

  constructor(private http: HttpClient) {
    this.theme$.next(this.firstTheme());
    this.apply(this.theme);
    this.loadFromAccount();
  }

  get theme(): Theme { return this.theme$.value; }
  get isDark(): boolean { return this.theme === 'dark'; }

  /** which theme to start with: saved choice, else the device's own setting, else the default (light) */
  private firstTheme(): Theme {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch {}
    return DEFAULT_THEME;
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

  /** the user flips the switch: change at once (no reload), remember it, save it to the account */
  toggle(): void { this.set(this.isDark ? 'light' : 'dark'); }

  set(theme: Theme): void {
    if (theme !== 'light' && theme !== 'dark') theme = DEFAULT_THEME;
    this.theme$.next(theme);
    this.apply(theme);
    try { localStorage.setItem(STORAGE_KEY, theme); } catch {}
    if (this.token) {
      this.saveToAccount(theme);
    } else {
      try { localStorage.setItem(PENDING_KEY, '1'); } catch {}   // save to the account after the next sign-in
    }
  }

  private apply(theme: Theme): void {
    try {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.setAttribute('data-theme', theme);
    } catch {}
  }

  private saveToAccount(theme: Theme): void {
    this.http.put(this.api, { theme }, this.options()).subscribe({
      next: () => { try { localStorage.removeItem(PENDING_KEY); } catch {} },
      error: () => {},   // fine: the choice is still kept in this browser
    });
  }

  /** signed in: bring the account's saved theme here, so it follows the user to any device */
  private loadFromAccount(): void {
    if (!this.token) return;
    let pending = false;
    try { pending = localStorage.getItem(PENDING_KEY) === '1'; } catch {}
    if (pending) {
      this.saveToAccount(this.theme);   // they chose a theme before signing in: keep that choice
      return;
    }
    this.http.get<any>(this.api, this.options()).subscribe({
      next: (p) => {
        if (p && (p.theme === 'light' || p.theme === 'dark') && p.theme !== this.theme) {
          this.theme$.next(p.theme);
          this.apply(p.theme);
          try { localStorage.setItem(STORAGE_KEY, p.theme); } catch {}
        }
      },
      error: () => {},
    });
  }
}
