import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommunityService, COMMUNITY_CATEGORIES } from '../../service/community.service';

// One post shown as a card (used in the feed, the Popular strip and on profile pages)
@Component({
  selector: 'app-post-card',
  template: `
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full">
      <a *ngIf="post.imageUrl" [routerLink]="['/community/post', post._id]">
        <img [src]="post.imageUrl" alt="Photo for {{ post.title }}" class="w-full h-44 object-cover" loading="lazy">
      </a>
      <div class="p-4 flex flex-col gap-2 flex-1">
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <span class="px-2 py-0.5 rounded-full bg-red-50 text-[#d84e55] font-medium">{{ label(post.category) | t }}</span>
          <span *ngIf="popular" class="px-2 py-0.5 rounded-full bg-orange-100 text-orange-600 font-medium">{{ '🔥 Popular' | t }}</span>
        </div>

        <a [routerLink]="['/community/post', post._id]"
           class="font-semibold text-lg text-gray-800 hover:text-[#d84e55] break-words">{{ post.title }}</a>

        <p class="text-sm text-gray-600 break-words">{{ post.body | slice:0:130 }}<span *ngIf="post.body && post.body.length > 130">…</span></p>

        <div class="mt-auto pt-2 flex items-center justify-between gap-2 text-sm text-gray-500">
          <a *ngIf="post.author" [routerLink]="['/community/user', post.author._id]" class="hover:underline truncate">
            {{ post.author.name }} <span *ngIf="post.author.isVerified" class="text-blue-500" [title]="'Verified user' | t">✔</span>
          </a>
          <span *ngIf="!post.author">{{ 'Unknown traveler' | t }}</span>
          <span class="whitespace-nowrap">{{ post.createdAt | tdate:'mediumDate' }}</span>
        </div>

        <div class="flex items-center gap-3 text-sm">
          <button type="button" (click)="like()"
                  class="px-3 py-1 rounded-full border min-h-[36px]"
                  [ngClass]="isLiked() ? 'bg-red-50 border-[#d84e55] text-[#d84e55]' : 'border-gray-300 text-gray-600 hover:bg-gray-50'">
            👍 {{ post.likeCount }}
          </button>
          <a [routerLink]="['/community/post', post._id]" class="text-gray-600 hover:underline">💬 {{ post.commentCount }}</a>
        </div>
      </div>
    </div>
  `
})
export class PostCardComponent {
  @Input() post: any = {};
  @Input() popular: boolean = false;
  @Output() message = new EventEmitter<string>();

  constructor(private cs: CommunityService) {}

  label(key: string): string {
    const found = COMMUNITY_CATEGORIES.find((c) => c.key === key);
    return found ? found.label : 'General';
  }

  isLiked(): boolean {
    const me = this.cs.user ? this.cs.user._id : '';
    return !!me && Array.isArray(this.post.likedBy) && this.post.likedBy.includes(me);
  }

  like(): void {
    if (this.cs.loginReason) {
      this.message.emit(this.cs.loginReason);
      return;
    }
    this.cs.like(this.post._id).subscribe({
      next: (r) => {
        this.post.likeCount = r.likeCount;
        const me = this.cs.user._id;
        const list: string[] = Array.isArray(this.post.likedBy) ? this.post.likedBy : [];
        this.post.likedBy = r.liked ? [...list, me] : list.filter((id) => id !== me);
      },
      error: (e) => this.message.emit(this.cs.errorText(e)),
    });
  }
}
