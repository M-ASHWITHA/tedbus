import { Component, OnInit } from '@angular/core';
import { NotificationService, NOTIFICATION_TYPES } from '../../service/notification.service';
import { I18nService } from '../../i18n/i18n.service';

// /notifications  -  notification history + settings
@Component({
  selector: 'app-notifications-page',
  template: `
    <div class="max-w-3xl mx-auto px-4 py-6">
      <h1 class="text-2xl md:text-3xl font-bold text-gray-800">{{ 'Notifications' | t }}</h1>

      <div *ngIf="!ns.isLoggedIn" class="mt-4 p-4 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800">
        {{ 'Please sign in with Google (button at the top right) to see your notifications. If you are already signed in, sign out and sign in again once.' | t }}
      </div>

      <ng-container *ngIf="ns.isLoggedIn">
        <!-- tabs -->
        <div class="flex gap-2 mt-4 mb-4">
          <button type="button" (click)="tab = 'history'" class="px-4 min-h-[40px] rounded-full border"
                  [ngClass]="tab === 'history' ? 'bg-[#d84e55] text-white border-[#d84e55]' : 'bg-white text-gray-700 border-gray-300'">{{ 'History' | t }}</button>
          <button type="button" (click)="openSettings()" class="px-4 min-h-[40px] rounded-full border"
                  [ngClass]="tab === 'settings' ? 'bg-[#d84e55] text-white border-[#d84e55]' : 'bg-white text-gray-700 border-gray-300'">{{ 'Settings' | t }}</button>
        </div>

        <!-- ================= HISTORY ================= -->
        <div *ngIf="tab === 'history'">
          <div class="flex gap-2 overflow-x-auto pb-2">
            <button type="button" (click)="setType('')" class="px-3 min-h-[36px] rounded-full border text-sm whitespace-nowrap"
                    [ngClass]="filterType === '' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-700 border-gray-300'">{{ 'All' | t }}</button>
            <button *ngFor="let t of types" type="button" (click)="setType(t.key)"
                    class="px-3 min-h-[36px] rounded-full border text-sm whitespace-nowrap"
                    [ngClass]="filterType === t.key ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-700 border-gray-300'">
              {{ t.icon }} {{ t.label | t }}
            </button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 my-3">
            <label class="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" [(ngModel)]="unreadOnly" (change)="reload()"> {{ 'Show unread only' | t }}
            </label>
            <button type="button" (click)="readAll()" class="px-3 min-h-[36px] rounded-lg border border-gray-300 text-sm hover:bg-gray-50">{{ 'Mark all as read' | t }}</button>
          </div>

          <div *ngIf="error" class="p-3 rounded-lg bg-red-50 border border-red-300 text-red-700 text-sm mb-3">{{ error | t }}</div>

          <div class="flex flex-col gap-3">
            <div *ngFor="let n of items" (click)="open(n)"
                 class="bg-white rounded-xl border p-4 cursor-pointer"
                 [ngClass]="n.read ? 'border-gray-200' : 'border-[#d84e55] bg-red-50/40'">
              <div class="flex items-start gap-3">
                <span class="text-2xl leading-none">{{ iconFor(n.type) }}</span>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between gap-2">
                    <p class="font-semibold text-gray-800 break-words">{{ n | ntext:'title' }}</p>
                    <span *ngIf="!n.read" class="w-2.5 h-2.5 rounded-full bg-[#d84e55] shrink-0" [title]="'Unread' | t"></span>
                  </div>
                  <p class="text-sm text-gray-600 mt-1 break-words">{{ n | ntext:'message' }}</p>
                  <p class="text-xs text-gray-400 mt-1">{{ n.createdAt | tdate:'medium' }}</p>

                  <!-- delivery status of each channel -->
                  <div class="flex flex-wrap gap-2 mt-2">
                    <span *ngFor="let c of n.channels" class="text-xs px-2 py-0.5 rounded-full"
                          [ngClass]="chipClass(c.status)" [title]="c.lastError || ''">
                      {{ channelLabel(c.channel) | t }}: {{ statusLabel(c.status) | t }}
                      <ng-container *ngIf="c.status === 'retrying'"> ({{ 'try' | t }} {{ c.attempts }}/3, {{ 'next' | t }} {{ c.nextRetryAt | tdate:'shortTime' }})</ng-container>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p *ngIf="loading" class="text-center text-gray-500 py-6">{{ 'Loading…' | t }}</p>
          <p *ngIf="!loading && !error && items.length === 0" class="text-center text-gray-500 py-10">
            No notifications yet. Make a booking, or use <b>{{ 'Settings → Send me a test notification' | t }}</b>.
          </p>
          <div *ngIf="hasMore && !loading" class="text-center mt-4">
            <button type="button" (click)="more()" class="px-6 min-h-[44px] rounded-lg border border-gray-300 hover:bg-gray-50">{{ 'Load more' | t }}</button>
          </div>
        </div>

        <!-- ================= SETTINGS ================= -->
        <div *ngIf="tab === 'settings' && prefs" class="bg-white rounded-xl border border-gray-200 p-4 md:p-6 flex flex-col gap-5">

          <label class="flex flex-col gap-1">
            <span class="text-sm font-medium text-gray-700">{{ 'Notification language' | t }}</span>
            <select [(ngModel)]="prefs.language" (ngModelChange)="onLanguage($event)" class="border border-gray-300 rounded-lg px-3 min-h-[44px] bg-white">
              <option *ngFor="let l of i18n.languages" [value]="l.code">{{ l.name }}</option>
            </select>
            <span class="text-xs text-gray-500">{{ 'New notifications are written in this language.' | t }}</span>
          </label>

          <div class="flex flex-col gap-3">
            <p class="text-sm font-medium text-gray-700">{{ 'How should we reach you?' | t }}</p>
            <label class="flex items-center justify-between gap-3 border border-gray-200 rounded-lg p-3">
              <span><b>{{ 'Email' | t }}</b><br><span class="text-xs text-gray-500">{{ 'Booking, cancellation, schedule and reminder emails' | t }}</span></span>
              <input type="checkbox" [(ngModel)]="prefs.email" class="w-5 h-5">
            </label>
            <label class="flex items-center justify-between gap-3 border border-gray-200 rounded-lg p-3">
              <span><b>{{ 'Push notifications' | t }}</b><br><span class="text-xs text-gray-500">{{ 'Pop-ups on your phone or computer (turn on per device below)' | t }}</span></span>
              <input type="checkbox" [(ngModel)]="prefs.push" class="w-5 h-5">
            </label>
            <label class="flex items-center justify-between gap-3 border border-gray-200 rounded-lg p-3">
              <span><b>{{ 'Offers and promotions' | t }}</b><br><span class="text-xs text-gray-500">{{ 'Turn off to stop all promotional messages' | t }}</span></span>
              <input type="checkbox" [(ngModel)]="prefs.promotional" class="w-5 h-5">
            </label>
            <p class="text-xs text-gray-500">{{ 'In-app notifications (this page and the bell) are always on.' | t }}</p>
          </div>

          <div class="flex items-center gap-3 flex-wrap">
            <button type="button" (click)="save()" [disabled]="saving"
                    class="px-5 min-h-[44px] rounded-lg bg-[#d84e55] text-white font-medium disabled:opacity-50">{{ (saving ? 'Saving…' : 'Save settings') | t }}</button>
            <span *ngIf="saveMessage" class="text-sm text-green-700">{{ saveMessage | t }}</span>
          </div>

          <hr>

          <div class="flex flex-col gap-2">
            <p class="text-sm font-medium text-gray-700">{{ 'Push notifications on this device' | t }}</p>
            <p class="text-sm text-gray-600">
              <ng-container [ngSwitch]="pushState">
                <span *ngSwitchCase="'unsupported'">{{ 'This browser does not support push notifications.' | t }}</span>
                <span *ngSwitchCase="'denied'">{{ 'Notifications are blocked for this site. Allow them in your browser settings.' | t }}</span>
                <span *ngSwitchCase="'enabled'">{{ '✅ Push is ON for this device.' | t }}</span>
                <span *ngSwitchDefault>{{ 'Push is OFF for this device.' | t }}</span>
              </ng-container>
            </p>
            <div class="flex gap-2 flex-wrap">
              <button *ngIf="pushState === 'disabled'" type="button" (click)="turnOnPush()" class="px-4 min-h-[44px] rounded-lg border border-gray-300 hover:bg-gray-50">{{ 'Turn on push for this device' | t }}</button>
              <button *ngIf="pushState === 'enabled'" type="button" (click)="turnOffPush()" class="px-4 min-h-[44px] rounded-lg border border-gray-300 hover:bg-gray-50">{{ 'Turn off push for this device' | t }}</button>
            </div>
            <p *ngIf="pushMessage" class="text-sm text-gray-700">{{ pushMessage | t }}</p>
          </div>

          <hr>

          <div class="flex flex-col gap-2">
            <p class="text-sm font-medium text-gray-700">{{ 'Try it' | t }}</p>
            <button type="button" (click)="sendTest()" class="self-start px-4 min-h-[44px] rounded-lg border border-gray-300 hover:bg-gray-50">{{ 'Send me a test notification' | t }}</button>
            <p *ngIf="testMessage" class="text-sm text-gray-700">{{ testMessage | t }}</p>
          </div>
        </div>
      </ng-container>
    </div>
  `
})
export class NotificationsPageComponent implements OnInit {
  types = NOTIFICATION_TYPES;
  tab: string = 'history';

  // history
  items: any[] = [];
  page: number = 1;
  hasMore: boolean = false;
  loading: boolean = false;
  error: string = '';
  filterType: string = '';
  unreadOnly: boolean = false;

  // settings
  prefs: any = null;
  saving: boolean = false;
  saveMessage: string = '';
  pushState: string = 'disabled';
  pushMessage: string = '';
  testMessage: string = '';

  constructor(public ns: NotificationService, public i18n: I18nService) {}

  /** the language picked here also changes the whole app, at once */
  onLanguage(code: string): void {
    this.i18n.setLang(code);
  }

  ngOnInit(): void {
    if (!this.ns.isLoggedIn) return;
    this.ns.startLive();
    this.reload();
    // a new notification arriving while this page is open shows up at the top
    this.ns.incoming$.subscribe((n: any) => {
      if (this.tab === 'history' && !this.filterType && !this.unreadOnly) this.items = [n, ...this.items];
    });
  }

  /* ----- history ----- */

  reload(): void {
    this.page = 1;
    this.items = [];
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.ns.list(this.page, this.filterType, this.unreadOnly).subscribe({
      next: (r) => {
        this.items = this.items.concat(r.items);
        this.hasMore = r.hasMore;
        this.loading = false;
        this.ns.unread$.next(r.unread);
      },
      error: (e) => {
        this.loading = false;
        this.error = this.ns.errorText(e);
      },
    });
  }

  more(): void {
    this.page++;
    this.load();
  }

  setType(key: string): void {
    this.filterType = key;
    this.reload();
  }

  open(n: any): void {
    if (n.read) return;
    this.ns.markRead(n._id).subscribe({
      next: () => {
        n.read = true;
        this.ns.unread$.next(Math.max(this.ns.unread$.value - 1, 0));
      },
      error: () => {},
    });
  }

  readAll(): void {
    this.ns.markAllRead().subscribe({
      next: () => {
        this.items.forEach((n) => (n.read = true));
        this.ns.unread$.next(0);
      },
      error: (e) => (this.error = this.ns.errorText(e)),
    });
  }

  iconFor(type: string): string {
    const found = this.types.find((t) => t.key === type);
    return found ? found.icon : '🔔';
  }
  channelLabel(channel: string): string {
    return channel === 'inapp' ? 'In-app' : channel === 'email' ? 'Email' : 'Push';
  }
  statusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      sent: 'sent', pending: 'sending', retrying: 'retrying', failed: 'failed', skipped: 'not sent',
    };
    return labels[status] || status;
  }
  chipClass(status: string): string {
    const classes: { [key: string]: string } = {
      sent: 'bg-green-100 text-green-700',
      pending: 'bg-blue-100 text-blue-700',
      retrying: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-red-100 text-red-700',
      skipped: 'bg-gray-100 text-gray-500',
    };
    return classes[status] || 'bg-gray-100 text-gray-500';
  }

  /* ----- settings ----- */

  openSettings(): void {
    this.tab = 'settings';
    this.saveMessage = '';
    this.ns.getPreferences().subscribe({
      next: (p) => (this.prefs = p),
      error: (e) => (this.error = this.ns.errorText(e)),
    });
    this.ns.pushStatus().then((s) => (this.pushState = s));
  }

  save(): void {
    this.saving = true;
    this.saveMessage = '';
    this.ns.savePreferences({
      email: this.prefs.email, push: this.prefs.push,
      promotional: this.prefs.promotional, language: this.prefs.language,
    }).subscribe({
      next: () => {
        this.saving = false;
        this.saveMessage = 'Saved ✔';
      },
      error: (e) => {
        this.saving = false;
        this.saveMessage = '';
        this.error = this.ns.errorText(e);
      },
    });
  }

  turnOnPush(): void {
    this.pushMessage = '';
    this.ns.enablePush()
      .then(() => this.ns.pushStatus().then((s) => (this.pushState = s)))
      .catch((e) => {
        this.pushMessage = e && e.message ? e.message : 'Could not turn on push.';
        this.ns.pushStatus().then((s) => (this.pushState = s));
      });
  }

  turnOffPush(): void {
    this.pushMessage = '';
    this.ns.disablePush()
      .then(() => this.ns.pushStatus().then((s) => (this.pushState = s)))
      .catch(() => (this.pushMessage = 'Could not turn off push.'));
  }

  sendTest(): void {
    this.testMessage = 'Sending…';
    this.ns.sendTest().subscribe({
      next: () => (this.testMessage = 'Sent! Look at the bell, the pop-up, your email and the History tab.'),
      error: (e) => (this.testMessage = this.ns.errorText(e)),
    });
  }
}
