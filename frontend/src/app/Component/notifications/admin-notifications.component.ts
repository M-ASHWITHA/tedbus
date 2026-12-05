import { Component, OnInit } from '@angular/core';
import { NotificationService } from '../../service/notification.service';
import { tr } from '../../i18n/i18n.service';

// /admin/notifications  -  for admins only: change a schedule, send an offer, watch delivery
@Component({
  selector: 'app-admin-notifications',
  template: `
    <div class="max-w-3xl mx-auto px-4 py-6">
      <h1 class="text-2xl font-bold text-gray-800">{{ 'Admin: notifications' | t }}</h1>
      <p class="text-sm text-gray-500 mb-4">{{ 'Change a bus schedule, send an offer, and watch delivery.' | t }}</p>

      <div *ngIf="!ns.isAdmin" class="p-4 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800">
        {{ 'This page is for admins only. (Add your email to ADMIN_EMAILS on the server, then sign out and sign in again.)' | t }}
      </div>

      <ng-container *ngIf="ns.isAdmin">

        <!-- delivery tracking -->
        <section class="bg-white rounded-xl border border-gray-200 p-4 mb-5">
          <h2 class="font-semibold text-gray-800 mb-2">{{ 'Delivery tracking' | t }}</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead><tr class="text-gray-500">
                <th class="py-1 pr-3">{{ 'Channel' | t }}</th><th class="pr-3">{{ 'Sent' | t }}</th><th class="pr-3">{{ 'Retrying' | t }}</th>
                <th class="pr-3">{{ 'Failed' | t }}</th><th class="pr-3">{{ 'Not sent' | t }}</th><th>{{ 'Pending' | t }}</th>
              </tr></thead>
              <tbody>
                <tr *ngFor="let r of rows" class="border-t border-gray-100">
                  <td class="py-1 pr-3 font-medium">{{ r.label | t }}</td>
                  <td class="pr-3 text-green-700">{{ r.sent }}</td><td class="pr-3 text-yellow-700">{{ r.retrying }}</td>
                  <td class="pr-3 text-red-700">{{ r.failed }}</td><td class="pr-3 text-gray-500">{{ r.skipped }}</td><td>{{ r.pending }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="flex flex-wrap gap-2 mt-3">
            <button type="button" (click)="loadStats()" class="px-3 min-h-[40px] rounded-lg border border-gray-300 text-sm">{{ 'Refresh' | t }}</button>
            <button type="button" (click)="retryFailed()" class="px-3 min-h-[40px] rounded-lg border border-gray-300 text-sm">{{ 'Retry failed deliveries' | t }}</button>
            <button type="button" (click)="runJobs()" class="px-3 min-h-[40px] rounded-lg border border-gray-300 text-sm">{{ 'Run reminders + retries now' | t }}</button>
          </div>
          <p *ngIf="jobMessage" class="text-sm text-gray-700 mt-2">{{ jobMessage | t }}</p>
        </section>

        <!-- schedule change -->
        <section class="bg-white rounded-xl border border-gray-200 p-4 mb-5 flex flex-col gap-3">
          <h2 class="font-semibold text-gray-800">{{ 'Schedule change' | t }}</h2>
          <p class="text-xs text-gray-500">{{ 'Changes the bus\\'s departure hour and notifies everyone with an upcoming booking on it.' | t }}</p>
          <label class="flex flex-col gap-1">
            <span class="text-sm text-gray-700">{{ 'Bus' | t }}</span>
            <select [(ngModel)]="busId" class="border border-gray-300 rounded-lg px-3 min-h-[44px] bg-white">
              <option value="">{{ 'Choose a bus…' | t }}</option>
              <option *ngFor="let b of buses" [value]="b._id">{{ b.operator }} · {{ b.from | t }} → {{ b.to | t }} · {{ 'now' | t }} {{ b.time }}:00</option>
            </select>
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-sm text-gray-700">{{ 'New departure hour (0 to 23)' | t }}</span>
            <input type="number" min="0" max="23" [(ngModel)]="newHour" class="border border-gray-300 rounded-lg px-3 min-h-[44px]">
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-sm text-gray-700">{{ 'Reason (optional)' | t }}</span>
            <input type="text" [(ngModel)]="reason" maxlength="100" [placeholder]="'e.g. Road work' | t" class="border border-gray-300 rounded-lg px-3 min-h-[44px]">
          </label>
          <button type="button" (click)="changeSchedule()" class="self-start px-5 min-h-[44px] rounded-lg bg-[#d84e55] text-white font-medium">{{ 'Change and notify' | t }}</button>
          <p *ngIf="scheduleMessage" class="text-sm text-gray-700">{{ scheduleMessage | t }}</p>
        </section>

        <!-- promotion -->
        <section class="bg-white rounded-xl border border-gray-200 p-4 flex flex-col gap-3">
          <h2 class="font-semibold text-gray-800">{{ 'Send an offer' | t }}</h2>
          <p class="text-xs text-gray-500">{{ 'Goes only to people who allow promotional messages.' | t }}</p>
          <textarea [(ngModel)]="offer" rows="3" maxlength="200" [placeholder]="'e.g. Flat 20% off on all Bangalore routes this weekend!' | t"
                    class="border border-gray-300 rounded-lg px-3 py-2"></textarea>
          <button type="button" (click)="sendOffer()" class="self-start px-5 min-h-[44px] rounded-lg bg-[#d84e55] text-white font-medium">{{ 'Send offer' | t }}</button>
          <p *ngIf="offerMessage" class="text-sm text-gray-700">{{ offerMessage | t }}</p>
        </section>
      </ng-container>
    </div>
  `
})
export class AdminNotificationsComponent implements OnInit {
  rows: any[] = [];
  buses: any[] = [];
  busId: string = '';
  newHour: number | null = null;
  reason: string = '';
  offer: string = '';
  jobMessage: string = '';
  scheduleMessage: string = '';
  offerMessage: string = '';

  constructor(public ns: NotificationService) {}

  ngOnInit(): void {
    if (!this.ns.isAdmin) return;
    this.loadStats();
    this.loadBuses();
  }

  loadBuses(): void {
    this.ns.adminBuses().subscribe({
      next: (b) => {
        this.buses = b;
        if (b.length === 0) this.scheduleMessage = 'No buses were found in the database.';
      },
      error: (e) => (this.scheduleMessage = tr('Could not load buses: {reason}', { reason: tr(this.ns.errorText(e)) })),
    });
  }

  loadStats(): void {
    this.ns.adminStats().subscribe({
      next: (stats) => {
        this.rows = ['inapp', 'email', 'push'].map((channel) => {
          const s = stats[channel] || {};
          return {
            channel, label: channel === 'inapp' ? 'In-app' : channel === 'email' ? 'Email' : 'Push', sent: s.sent || 0, retrying: s.retrying || 0,
            failed: s.failed || 0, skipped: s.skipped || 0, pending: s.pending || 0,
          };
        });
      },
      error: (e) => (this.jobMessage = this.ns.errorText(e)),
    });
  }

  retryFailed(): void {
    this.jobMessage = 'Working…';
    this.ns.adminRetryFailed().subscribe({
      next: (r) => {
        this.jobMessage = tr('Reset {reset} failed delivery(ies); tried {retried} notification(s) again.', { reset: r.reset, retried: r.retried });
        this.loadStats();
      },
      error: (e) => (this.jobMessage = this.ns.errorText(e)),
    });
  }

  runJobs(): void {
    this.jobMessage = 'Working…';
    this.ns.adminRunJobs().subscribe({
      next: (r) => {
        this.jobMessage = tr('Retried {retried} notification(s); sent {reminders} journey reminder(s).', { retried: r.retried, reminders: r.reminders });
        this.loadStats();
      },
      error: (e) => (this.jobMessage = this.ns.errorText(e)),
    });
  }

  changeSchedule(): void {
    if (!this.busId || this.newHour === null) {
      this.scheduleMessage = 'Please choose a bus and a new hour.';
      return;
    }
    this.scheduleMessage = 'Working…';
    this.ns.adminScheduleChange({ busId: this.busId, newTime: this.newHour, reason: this.reason }).subscribe({
      next: (r) => {
        this.scheduleMessage = tr('Done. {bookings} booking(s) updated, {notified} customer(s) notified.', { bookings: r.bookings, notified: r.notified });
        this.loadBuses();
        this.loadStats();
      },
      error: (e) => (this.scheduleMessage = this.ns.errorText(e)),
    });
  }

  sendOffer(): void {
    this.offerMessage = 'Sending…';
    this.ns.adminPromotion(this.offer).subscribe({
      next: (r) => {
        this.offerMessage = tr('Sent to {sent} customer(s). {optedOut} customer(s) opted out of offers.', { sent: r.sent, optedOut: r.optedOut });
        this.loadStats();
      },
      error: (e) => (this.offerMessage = this.ns.errorText(e)),
    });
  }
}
