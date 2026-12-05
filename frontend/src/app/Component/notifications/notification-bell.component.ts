import { Component } from '@angular/core';
import { NotificationService } from '../../service/notification.service';

// The little bell in the navbar with the unread number
@Component({
  selector: 'app-notification-bell',
  template: `
    <a routerLink="/notifications" [attr.aria-label]="'Notifications' | t"
       class="relative flex items-center justify-center h-10 w-10 rounded-lg hover:bg-gray-100 cursor-pointer">
      <i class="fa-regular fa-bell text-[#4a4a4a] text-xl"></i>
      <span *ngIf="(ns.unread$ | async) as count"
            class="absolute top-0 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-[#d84e55] text-white text-[10px] font-bold flex items-center justify-center">
        {{ count > 99 ? '99+' : count }}
      </span>
    </a>
  `
})
export class NotificationBellComponent {
  constructor(public ns: NotificationService) {}
}
