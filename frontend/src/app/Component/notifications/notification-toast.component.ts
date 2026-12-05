import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationService } from '../../service/notification.service';

// Lives once in app.component.html:
//  - opens the real-time connection when the user is signed in
//  - shows a small pop-up whenever a new notification arrives
@Component({
  selector: 'app-notification-toast',
  template: `
    <div class="fixed top-16 right-3 z-[100] flex flex-col gap-2 w-[calc(100%-1.5rem)] sm:w-80">
      <div *ngFor="let t of toasts" (click)="open(t)"
           class="bg-white border-l-4 border-[#d84e55] shadow-lg rounded-lg p-3 cursor-pointer">
        <p class="font-semibold text-sm text-gray-800">{{ t | ntext:'title' }}</p>
        <p class="text-xs text-gray-600 mt-1 break-words">{{ t | ntext:'message' }}</p>
      </div>
    </div>
  `
})
export class NotificationToastComponent implements OnInit, OnDestroy {
  toasts: any[] = [];
  private subscription: any;

  constructor(private ns: NotificationService, private router: Router) {}

  ngOnInit(): void {
    if (this.ns.isLoggedIn) {
      this.ns.refreshUnread();
      this.ns.startLive();
    }
    this.subscription = this.ns.incoming$.subscribe((n: any) => {
      this.toasts = [n, ...this.toasts].slice(0, 3);
      setTimeout(() => (this.toasts = this.toasts.filter((x) => x !== n)), 7000);
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) this.subscription.unsubscribe();
  }

  open(t: any): void {
    this.toasts = this.toasts.filter((x) => x !== t);
    this.router.navigate(['/notifications']);
  }
}
