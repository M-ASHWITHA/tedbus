import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommunityService, COMMUNITY_CATEGORIES } from '../../service/community.service';

// /community  - the forum home: Popular posts + posts by topic
@Component({
  selector: 'app-community-feed',
  template: `
    <div class="max-w-6xl mx-auto px-4 py-6">

      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 class="text-2xl md:text-3xl font-bold text-gray-800">{{ 'Traveler Community' | t }}</h1>
          <p class="text-gray-500 text-sm">{{ 'Share bus journey stories, travel tips and photos with fellow travelers.' | t }}</p>
        </div>
        <div class="flex gap-2">
          <a *ngIf="cs.isAdmin" routerLink="/community/moderation"
             class="px-4 min-h-[44px] flex items-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">{{ 'Moderation' | t }}</a>
          <button type="button" (click)="newPost()"
                  class="px-4 min-h-[44px] rounded-lg bg-[#d84e55] text-white font-medium hover:opacity-90">{{ '+ New post' | t }}</button>
        </div>
      </div>

      <div *ngIf="notice" class="mb-4 p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm">{{ notice | t }}</div>

      <!-- Popular -->
      <div *ngIf="trending.length > 0" class="mb-6">
        <h2 class="text-lg font-semibold text-gray-800 mb-2">{{ '🔥 Popular right now' | t }}</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <app-post-card *ngFor="let t of trending" [post]="t" [popular]="true" (message)="flash($event)"></app-post-card>
        </div>
      </div>

      <!-- Forums / topics -->
      <h2 class="text-lg font-semibold text-gray-800 mb-2">{{ 'Forums' | t }}</h2>
      <div class="flex gap-2 overflow-x-auto pb-2 mb-4">
        <button *ngFor="let c of categories" type="button" (click)="choose(c.key)"
                class="px-4 min-h-[40px] rounded-full border whitespace-nowrap"
                [ngClass]="selected === c.key ? 'bg-[#d84e55] text-white border-[#d84e55]' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'">
          {{ c.label | t }}
        </button>
      </div>

      <div *ngIf="error" class="p-3 rounded-lg bg-red-50 border border-red-300 text-red-700 text-sm mb-4">{{ error | t }}</div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <app-post-card *ngFor="let p of posts" [post]="p" (message)="flash($event)"></app-post-card>
      </div>

      <p *ngIf="loading" class="text-center text-gray-500 py-6">{{ 'Loading posts…' | t }}</p>
      <p *ngIf="!loading && !error && posts.length === 0" class="text-center text-gray-500 py-10">
        {{ 'No posts here yet. Be the first to share something!' | t }}
      </p>

      <div *ngIf="hasMore && !loading" class="text-center mt-6">
        <button type="button" (click)="more()" class="px-6 min-h-[44px] rounded-lg border border-gray-300 hover:bg-gray-50">{{ 'Load more' | t }}</button>
      </div>
    </div>
  `
})
export class CommunityFeedComponent implements OnInit {
  categories = [{ key: 'all', label: 'All' }, ...COMMUNITY_CATEGORIES];
  selected: string = 'all';
  posts: any[] = [];
  trending: any[] = [];
  page: number = 1;
  loading: boolean = false;
  hasMore: boolean = false;
  error: string = '';
  notice: string = '';

  constructor(public cs: CommunityService, private router: Router) {}

  ngOnInit(): void {
    this.cs.getTrending().subscribe({ next: (t) => (this.trending = t), error: () => {} });
    this.load(true);
  }

  choose(key: string): void {
    this.selected = key;
    this.load(true);
  }

  load(reset: boolean): void {
    if (reset) {
      this.page = 1;
      this.posts = [];
    }
    this.loading = true;
    this.error = '';
    this.cs.getPosts(this.selected, this.page).subscribe({
      next: (list) => {
        this.posts = this.posts.concat(list);
        this.hasMore = list.length >= 12;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Could not load posts. Please check that the server is running and try again.';
      },
    });
  }

  more(): void {
    this.page++;
    this.load(false);
  }

  newPost(): void {
    if (this.cs.cannotPostReason) {
      this.flash(this.cs.cannotPostReason);
      return;
    }
    this.router.navigate(['/community/new']);
  }

  flash(text: string): void {
    this.notice = text;
    setTimeout(() => (this.notice = ''), 5000);
  }
}
