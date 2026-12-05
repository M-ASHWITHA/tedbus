import { Component, OnInit } from '@angular/core';
import { tr } from '../../i18n/i18n.service';
import { CommunityService } from '../../service/community.service';

// /community/moderation  - moderators review reported posts
@Component({
  selector: 'app-moderation',
  template: `
    <div class="max-w-4xl mx-auto px-4 py-6">
      <a routerLink="/community" class="text-sm text-gray-500 hover:underline">{{ '← Back to community' | t }}</a>
      <h1 class="text-2xl font-bold text-gray-800 mt-2 mb-1">{{ 'Moderation' | t }}</h1>
      <p class="text-sm text-gray-500 mb-4">{{ 'Posts reported by users, or hidden automatically after 3 reports.' | t }}</p>

      <div *ngIf="!cs.isAdmin" class="p-4 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800">
        {{ 'This page is for moderators only. (Add your email to ADMIN_EMAILS on the server, then sign out and sign in again.)' | t }}
      </div>

      <ng-container *ngIf="cs.isAdmin">
        <div *ngIf="notice" class="mb-4 p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm">{{ notice | t }}</div>
        <p *ngIf="loading" class="text-gray-500 py-6 text-center">{{ 'Loading…' | t }}</p>
        <p *ngIf="!loading && posts.length === 0" class="text-gray-500 py-6 text-center">{{ 'Nothing to review. 🎉' | t }}</p>

        <div class="flex flex-col gap-4">
          <div *ngFor="let p of posts" class="bg-white rounded-xl border border-gray-200 p-4">
            <div class="flex flex-wrap items-center gap-2 text-xs mb-2">
              <span *ngIf="p.hidden" class="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-medium">{{ 'Hidden' | t }}</span>
              <span class="px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800 font-medium">{{ '{n} report(s)' | t:{n: p.reports.length} }}</span>
              <span class="text-gray-500">{{ 'by {name}' | t:{name: (p.author ? p.author.name : ('unknown' | t))} }}</span>
            </div>
            <h2 class="font-semibold text-gray-800 break-words">{{ p.title }}</h2>
            <p class="text-sm text-gray-600 mt-1 whitespace-pre-line break-words">{{ p.body }}</p>
            <img *ngIf="p.imageUrl" [src]="p.imageUrl" alt="" class="mt-2 rounded-lg max-h-48 object-cover">

            <ul *ngIf="p.reports.length > 0" class="mt-3 text-sm text-gray-600 list-disc pl-5">
              <li *ngFor="let r of p.reports">{{ r.reason }}</li>
            </ul>

            <div class="flex flex-wrap gap-2 mt-4">
              <button type="button" (click)="restore(p)" class="px-4 min-h-[40px] rounded-lg bg-green-600 text-white text-sm">{{ 'Keep / Restore' | t }}</button>
              <button *ngIf="!p.hidden" type="button" (click)="hide(p)" class="px-4 min-h-[40px] rounded-lg bg-gray-700 text-white text-sm">{{ 'Hide' | t }}</button>
              <button type="button" (click)="remove(p)" class="px-4 min-h-[40px] rounded-lg border border-red-300 text-red-600 text-sm hover:bg-red-50">{{ 'Delete' | t }}</button>
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  `
})
export class ModerationComponent implements OnInit {
  posts: any[] = [];
  loading: boolean = false;
  notice: string = '';

  constructor(public cs: CommunityService) {}

  ngOnInit(): void {
    if (this.cs.isAdmin) this.load();
  }

  load(): void {
    this.loading = true;
    this.cs.getReported().subscribe({
      next: (list) => {
        this.posts = list;
        this.loading = false;
      },
      error: (e) => {
        this.loading = false;
        this.flash(this.cs.errorText(e));
      },
    });
  }

  restore(p: any): void {
    this.cs.restore(p._id).subscribe({ next: () => this.load(), error: (e) => this.flash(this.cs.errorText(e)) });
  }
  hide(p: any): void {
    this.cs.hide(p._id).subscribe({ next: () => this.load(), error: (e) => this.flash(this.cs.errorText(e)) });
  }
  remove(p: any): void {
    if (!confirm(tr('Delete this post permanently?'))) return;
    this.cs.deletePost(p._id).subscribe({ next: () => this.load(), error: (e) => this.flash(this.cs.errorText(e)) });
  }

  flash(text: string): void {
    this.notice = text;
    setTimeout(() => (this.notice = ''), 5000);
  }
}
