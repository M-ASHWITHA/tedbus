import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, firstValueFrom } from 'rxjs';
import { url } from '../config';

// The kinds of notification (used for icons and filter buttons)
export const NOTIFICATION_TYPES = [
  { key: 'booking_confirmation', label: 'Bookings', icon: '✅' },
  { key: 'cancellation', label: 'Cancellations', icon: '❌' },
  { key: 'schedule_change', label: 'Schedule changes', icon: '⚠️' },
  { key: 'journey_reminder', label: 'Reminders', icon: '⏰' },
  { key: 'promotional', label: 'Offers', icon: '🎉' },
];

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private api: string = url + 'api/notifications';

  /** number shown on the bell */
  unread$ = new BehaviorSubject<number>(0);
  /** every notification that arrives live (used for the pop-up) */
  incoming$ = new Subject<any>();

  private source: EventSource | null = null;

  constructor(private http: HttpClient) {}

  /* ---------- who is signed in? ---------- */

  get user(): any {
    try {
      const raw = sessionStorage.getItem('Loggedinuser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  get token(): string { return this.user && this.user.token ? this.user.token : ''; }
  get isLoggedIn(): boolean { return !!this.token; }
  get isAdmin(): boolean { return !!(this.user && this.user.role === 'admin'); }

  errorText(e: any): string {
    if (e && e.status === 0) return 'err.network';
    return (e && e.error && e.error.message) || 'Something went wrong. Please try again.';
  }

  private options() {
    return { headers: new HttpHeaders({ Authorization: 'Bearer ' + this.token }) };
  }

  /* ---------- history ---------- */

  list(page: number, type: string, unreadOnly: boolean): Observable<any> {
    let address = `${this.api}/?page=${page}`;
    if (type) address += `&type=${type}`;
    if (unreadOnly) address += '&unread=true';
    return this.http.get<any>(address, this.options());
  }

  refreshUnread(): void {
    if (!this.isLoggedIn) return;
    this.http.get<any>(`${this.api}/unread-count`, this.options()).subscribe({
      next: (r) => this.unread$.next(r.unread),
      error: () => {},
    });
  }

  markRead(id: string): Observable<any> {
    return this.http.patch<any>(`${this.api}/${id}/read`, {}, this.options());
  }
  markAllRead(): Observable<any> {
    return this.http.post<any>(`${this.api}/read-all`, {}, this.options());
  }

  /* ---------- preferences ---------- */

  getPreferences(): Observable<any> {
    return this.http.get<any>(`${this.api}/preferences`, this.options());
  }
  savePreferences(prefs: any): Observable<any> {
    return this.http.put<any>(`${this.api}/preferences`, prefs, this.options());
  }
  sendTest(): Observable<any> {
    return this.http.post<any>(`${this.api}/test`, {}, this.options());
  }

  /* ---------- real time (Server-Sent Events) ---------- */

  startLive(): void {
    if (this.source || !this.isLoggedIn || typeof EventSource === 'undefined') return;
    this.source = new EventSource(`${this.api}/stream?token=${encodeURIComponent(this.token)}`);
    this.source.addEventListener('notification', (event: Event) => {
      try {
        const notification = JSON.parse((event as MessageEvent).data);
        this.unread$.next(this.unread$.value + 1);
        this.incoming$.next(notification);
      } catch {
        // ignore a broken message
      }
    });
    // If the connection drops (for example the free server went to sleep) the browser reconnects by itself.
  }

  /* ---------- push notifications on this device ---------- */

  get pushSupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  async pushStatus(): Promise<'unsupported' | 'denied' | 'enabled' | 'disabled'> {
    if (!this.pushSupported) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = registration ? await registration.pushManager.getSubscription() : null;
    return subscription ? 'enabled' : 'disabled';
  }

  async enablePush(): Promise<void> {
    if (!this.pushSupported) throw new Error('This browser does not support push notifications.');
    const keyResponse: any = await firstValueFrom(this.http.get<any>(`${this.api}/push/public-key`));
    if (!keyResponse.publicKey) throw new Error('Push is not set up on the server yet (VAPID keys are missing).');

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      throw new Error('Notifications are blocked. Allow them for this site in your browser settings, then try again.');
    }

    const registration = await navigator.serviceWorker.register('/push-sw.js');
    await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.toUint8Array(keyResponse.publicKey) as any,
      });
    }
    await firstValueFrom(
      this.http.post<any>(`${this.api}/push/subscribe`, { subscription: subscription.toJSON() }, this.options())
    );
  }

  async disablePush(): Promise<void> {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = registration ? await registration.pushManager.getSubscription() : null;
    if (!subscription) return;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await firstValueFrom(this.http.post<any>(`${this.api}/push/unsubscribe`, { endpoint }, this.options()));
  }

  private toUint8Array(base64: string): Uint8Array {
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }

  /* ---------- admin ---------- */

  adminBuses(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/admin/buses`, this.options());
  }
  adminScheduleChange(body: any): Observable<any> {
    return this.http.post<any>(`${this.api}/admin/schedule-change`, body, this.options());
  }
  adminPromotion(offer: string): Observable<any> {
    return this.http.post<any>(`${this.api}/admin/promotion`, { offer }, this.options());
  }
  adminStats(): Observable<any> {
    return this.http.get<any>(`${this.api}/admin/stats`, this.options());
  }
  adminRetryFailed(): Observable<any> {
    return this.http.post<any>(`${this.api}/admin/retry-failed`, {}, this.options());
  }
  adminRunJobs(): Observable<any> {
    return this.http.post<any>(`${this.api}/admin/run-jobs`, {}, this.options());
  }
}
