import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { tr } from '../../i18n/i18n.service';
import { CommunityService, COMMUNITY_CATEGORIES } from '../../service/community.service';

// /community/post/:id  - read one post, like, comment, report, share
@Component({
  selector: 'app-post-detail',
  template: `
    <div class="max-w-3xl mx-auto px-4 py-6">
      <a routerLink="/community" class="text-sm text-gray-500 hover:underline">{{ '← Back to community' | t }}</a>

      <p *ngIf="loading" class="text-gray-500 py-10 text-center">{{ 'Loading…' | t }}</p>
      <div *ngIf="error" class="mt-4 p-4 rounded-lg bg-red-50 border border-red-300 text-red-700">{{ error | t }}</div>

      <div *ngIf="notice" class="mt-4 p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm">{{ notice | t }}</div>

      <article *ngIf="post" class="mt-3 bg-white rounded-xl border border-gray-200 overflow-hidden">
        <img *ngIf="post.imageUrl" [src]="post.imageUrl" [alt]="post.title" class="w-full max-h-[28rem] object-cover">

        <div class="p-4 md:p-6">
          <span class="px-2 py-0.5 rounded-full bg-red-50 text-[#d84e55] text-xs font-medium">{{ label(post.category) | t }}</span>
          <h1 class="text-2xl md:text-3xl font-bold text-gray-800 mt-2 break-words">{{ post.title }}</h1>

          <div class="flex flex-wrap items-center gap-x-3 text-sm text-gray-500 mt-1">
            <a *ngIf="post.author" [routerLink]="['/community/user', post.author._id]" class="hover:underline">
              {{ post.author.name }} <span *ngIf="post.author.isVerified" class="text-blue-500" [title]="'Verified user' | t">✔</span>
            </a>
            <span>{{ post.createdAt | tdate:'medium' }}</span>
          </div>

          <p class="mt-4 text-gray-700 whitespace-pre-line break-words">{{ post.body }}</p>

          <!-- actions -->
          <div class="flex flex-wrap items-center gap-2 mt-5">
            <button type="button" (click)="like()" class="px-4 min-h-[44px] rounded-full border"
                    [ngClass]="isLiked() ? 'bg-red-50 border-[#d84e55] text-[#d84e55]' : 'border-gray-300 text-gray-700 hover:bg-gray-50'">
              👍 {{ post.likeCount }} {{ (isLiked() ? 'Liked' : 'Like') | t }}
            </button>
            <button type="button" (click)="reportOpen = !reportOpen" class="px-4 min-h-[44px] rounded-full border border-gray-300 text-gray-700 hover:bg-gray-50">
              {{ '🚩 Report' | t }}
            </button>
            <button *ngIf="canDelete()" type="button" (click)="remove()" class="px-4 min-h-[44px] rounded-full border border-red-300 text-red-600 hover:bg-red-50">
              {{ '🗑 Delete' | t }}
            </button>
          </div>

          <!-- report -->
          <div *ngIf="reportOpen" class="mt-3 p-3 rounded-lg bg-gray-50 border border-gray-200 flex flex-col sm:flex-row gap-2">
            <select [(ngModel)]="reportReason" class="border border-gray-300 rounded-lg px-3 min-h-[44px] bg-white flex-1">
              <option *ngFor="let r of reasons" [value]="r">{{ r | t }}</option>
            </select>
            <button type="button" (click)="sendReport()" class="px-4 min-h-[44px] rounded-lg bg-gray-800 text-white">{{ 'Send report' | t }}</button>
          </div>

          <!-- share -->
          <div class="mt-5 pt-4 border-t border-gray-100">
            <p class="text-sm font-medium text-gray-700 mb-2">{{ 'Share this post' | t }}</p>
            <div class="flex flex-wrap gap-2">
              <button type="button" (click)="share('whatsapp')" class="px-3 min-h-[40px] rounded-lg bg-green-500 text-white text-sm">WhatsApp</button>
              <button type="button" (click)="share('twitter')" class="px-3 min-h-[40px] rounded-lg bg-gray-900 text-white text-sm">X / Twitter</button>
              <button type="button" (click)="share('facebook')" class="px-3 min-h-[40px] rounded-lg bg-blue-600 text-white text-sm">Facebook</button>
              <button type="button" (click)="share('linkedin')" class="px-3 min-h-[40px] rounded-lg bg-sky-700 text-white text-sm">LinkedIn</button>
              <button type="button" (click)="copyLink()" class="px-3 min-h-[40px] rounded-lg border border-gray-300 text-sm hover:bg-gray-50">{{ 'Copy link' | t }}</button>
              <button *ngIf="canNativeShare" type="button" (click)="nativeShare()" class="px-3 min-h-[40px] rounded-lg border border-gray-300 text-sm hover:bg-gray-50">{{ 'More…' | t }}</button>
            </div>
          </div>
        </div>
      </article>

      <!-- comments -->
      <section *ngIf="post" class="mt-6">
        <h2 class="text-lg font-semibold text-gray-800 mb-3">{{ 'Comments ({n})' | t:{n: post.comments ? post.comments.length : 0} }}</h2>

        <div *ngIf="cs.cannotPostReason" class="p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm mb-4">
          {{ cs.cannotPostReason | t }}
        </div>

        <div *ngIf="!cs.cannotPostReason" class="flex flex-col gap-2 mb-4">
          <textarea [(ngModel)]="commentText" rows="3" maxlength="1000" [placeholder]="'Write a comment…' | t"
                    class="border border-gray-300 rounded-lg px-3 py-2"></textarea>
          <button type="button" (click)="sendComment()" [disabled]="sending"
                  class="self-end px-5 min-h-[44px] rounded-lg bg-[#d84e55] text-white disabled:opacity-50">
            {{ (sending ? 'Sending…' : 'Comment') | t }}
          </button>
        </div>

        <div class="flex flex-col gap-3">
          <div *ngFor="let c of post.comments" class="bg-white rounded-lg border border-gray-200 p-3">
            <div class="text-sm text-gray-500 flex flex-wrap gap-x-2">
              <a *ngIf="c.author" [routerLink]="['/community/user', c.author._id]" class="font-medium text-gray-700 hover:underline">
                {{ c.author.name }} <span *ngIf="c.author.isVerified" class="text-blue-500">✔</span>
              </a>
              <span>{{ c.createdAt | tdate:'medium' }}</span>
            </div>
            <p class="mt-1 text-gray-700 whitespace-pre-line break-words">{{ c.text }}</p>
          </div>
          <p *ngIf="!post.comments || post.comments.length === 0" class="text-gray-500 text-sm">{{ 'No comments yet.' | t }}</p>
        </div>
      </section>
    </div>
  `
})
export class PostDetailComponent implements OnInit {
  post: any = null;
  loading: boolean = true;
  error: string = '';
  notice: string = '';
  commentText: string = '';
  sending: boolean = false;
  reportOpen: boolean = false;
  reasons: string[] = ['Spam', 'Offensive or abusive', 'Misleading information', 'Other'];
  reportReason: string = 'Spam';
  canNativeShare: boolean = typeof (navigator as any).share === 'function';

  constructor(public cs: CommunityService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) this.load(id);
    });
  }

  load(id: string): void {
    this.loading = true;
    this.error = '';
    this.cs.getPost(id).subscribe({
      next: (post) => {
        this.post = post;
        this.loading = false;
      },
      error: (e) => {
        this.post = null;
        this.loading = false;
        this.error = this.cs.errorText(e);
      },
    });
  }

  label(key: string): string {
    const found = COMMUNITY_CATEGORIES.find((c) => c.key === key);
    return found ? found.label : 'General';
  }

  flash(text: string): void {
    this.notice = text;
    setTimeout(() => (this.notice = ''), 5000);
  }

  /* like */
  isLiked(): boolean {
    const me = this.cs.user ? this.cs.user._id : '';
    return !!me && Array.isArray(this.post.likedBy) && this.post.likedBy.includes(me);
  }
  like(): void {
    if (this.cs.loginReason) {
      this.flash(this.cs.loginReason);
      return;
    }
    this.cs.like(this.post._id).subscribe({
      next: (r) => {
        this.post.likeCount = r.likeCount;
        const me = this.cs.user._id;
        const list: string[] = Array.isArray(this.post.likedBy) ? this.post.likedBy : [];
        this.post.likedBy = r.liked ? [...list, me] : list.filter((id) => id !== me);
      },
      error: (e) => this.flash(this.cs.errorText(e)),
    });
  }

  /* comment */
  sendComment(): void {
    const text = this.commentText.trim();
    if (!text) {
      this.flash('Please write something first.');
      return;
    }
    this.sending = true;
    this.cs.comment(this.post._id, text).subscribe({
      next: () => {
        this.commentText = '';
        this.sending = false;
        this.load(this.post._id);
      },
      error: (e) => {
        this.sending = false;
        this.flash(this.cs.errorText(e));
      },
    });
  }

  /* report + delete */
  sendReport(): void {
    if (this.cs.loginReason) {
      this.flash(this.cs.loginReason);
      return;
    }
    this.cs.report(this.post._id, this.reportReason).subscribe({
      next: () => {
        this.reportOpen = false;
        this.flash('Thank you. Our moderators will review this post.');
      },
      error: (e) => this.flash(this.cs.errorText(e)),
    });
  }

  canDelete(): boolean {
    const me = this.cs.user;
    if (!me || !this.post) return false;
    return this.cs.isAdmin || (!!this.post.author && this.post.author._id === me._id);
  }
  remove(): void {
    if (!confirm(tr('Delete this post permanently?'))) return;
    this.cs.deletePost(this.post._id).subscribe({
      next: () => this.router.navigate(['/community']),
      error: (e) => this.flash(this.cs.errorText(e)),
    });
  }

  /* share (the link brings people back to this page on your site) */
  get shareUrl(): string {
    return window.location.origin + '/community/post/' + this.post._id;
  }
  share(where: string): void {
    const link = encodeURIComponent(this.shareUrl);
    const text = encodeURIComponent(this.post.title + ' - TedBus Community');
    const addresses: { [key: string]: string } = {
      whatsapp: `https://wa.me/?text=${text}%20${link}`,
      twitter: `https://twitter.com/intent/tweet?text=${text}&url=${link}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${link}`,
    };
    window.open(addresses[where], '_blank', 'noopener');
  }
  copyLink(): void {
    navigator.clipboard.writeText(this.shareUrl).then(
      () => this.flash('Link copied!'),
      () => this.flash('Could not copy. Please copy the address from the browser bar.')
    );
  }
  nativeShare(): void {
    (navigator as any).share({ title: this.post.title, url: this.shareUrl }).catch(() => {});
  }
}
