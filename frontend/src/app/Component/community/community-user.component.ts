import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommunityService } from '../../service/community.service';

// /community/user/:id  - a traveler's profile: their posts and comments
@Component({
  selector: 'app-community-user',
  template: `
    <div class="max-w-6xl mx-auto px-4 py-6">
      <a routerLink="/community" class="text-sm text-gray-500 hover:underline">{{ '← Back to community' | t }}</a>

      <p *ngIf="loading" class="text-gray-500 py-10 text-center">{{ 'Loading…' | t }}</p>
      <div *ngIf="error" class="mt-4 p-4 rounded-lg bg-red-50 border border-red-300 text-red-700">{{ error | t }}</div>
      <div *ngIf="notice" class="mt-4 p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm">{{ notice | t }}</div>

      <ng-container *ngIf="data">
        <div class="mt-3 bg-white rounded-xl border border-gray-200 p-4 md:p-6 flex items-center gap-4">
          <div class="w-16 h-16 rounded-full bg-[#d84e55] text-white flex items-center justify-center text-2xl font-bold shrink-0">
            {{ data.user.name ? data.user.name.charAt(0).toUpperCase() : '?' }}
          </div>
          <div>
            <h1 class="text-xl md:text-2xl font-bold text-gray-800">
              {{ data.user.name }}
              <span *ngIf="data.user.isVerified" class="text-sm font-medium text-blue-600 bg-blue-50 rounded-full px-2 py-0.5 ml-1">{{ '✔ Verified' | t }}</span>
            </h1>
            <p class="text-sm text-gray-500">
              {{ 'Member since {date} · {posts} posts · {comments} comments' | t:{date: (data.user.joined | tdate:'mediumDate'), posts: data.posts.length, comments: data.comments.length} }}
            </p>
          </div>
        </div>

        <div class="flex gap-2 mt-5 mb-4">
          <button type="button" (click)="tab = 'posts'" class="px-4 min-h-[40px] rounded-full border"
                  [ngClass]="tab === 'posts' ? 'bg-[#d84e55] text-white border-[#d84e55]' : 'bg-white border-gray-300 text-gray-700'">{{ 'Posts' | t }}</button>
          <button type="button" (click)="tab = 'comments'" class="px-4 min-h-[40px] rounded-full border"
                  [ngClass]="tab === 'comments' ? 'bg-[#d84e55] text-white border-[#d84e55]' : 'bg-white border-gray-300 text-gray-700'">{{ 'Comments' | t }}</button>
        </div>

        <div *ngIf="tab === 'posts'">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <app-post-card *ngFor="let p of data.posts" [post]="p" (message)="flash($event)"></app-post-card>
          </div>
          <p *ngIf="data.posts.length === 0" class="text-gray-500 py-6 text-center">{{ 'No posts yet.' | t }}</p>
        </div>

        <div *ngIf="tab === 'comments'" class="flex flex-col gap-3">
          <a *ngFor="let c of data.comments" [routerLink]="['/community/post', c.postId]"
             class="bg-white rounded-lg border border-gray-200 p-3 hover:bg-gray-50">
            <p class="text-xs text-gray-500">{{ 'On "{title}" · {date}' | t:{title: c.postTitle, date: (c.createdAt | tdate:'mediumDate')} }}</p>
            <p class="text-gray-700 mt-1 break-words">{{ c.text }}</p>
          </a>
          <p *ngIf="data.comments.length === 0" class="text-gray-500 py-6 text-center">{{ 'No comments yet.' | t }}</p>
        </div>
      </ng-container>
    </div>
  `
})
export class CommunityUserComponent implements OnInit {
  data: any = null;
  tab: string = 'posts';
  loading: boolean = true;
  error: string = '';
  notice: string = '';

  constructor(private cs: CommunityService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (!id) return;
      this.loading = true;
      this.error = '';
      this.cs.getUserActivity(id).subscribe({
        next: (d) => {
          this.data = d;
          this.loading = false;
        },
        error: (e) => {
          this.data = null;
          this.loading = false;
          this.error = this.cs.errorText(e);
        },
      });
    });
  }

  flash(text: string): void {
    this.notice = text;
    setTimeout(() => (this.notice = ''), 5000);
  }
}
