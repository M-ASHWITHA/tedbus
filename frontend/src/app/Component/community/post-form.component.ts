import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommunityService, COMMUNITY_CATEGORIES } from '../../service/community.service';

// /community/new  - write a post (story, tip, photo)
@Component({
  selector: 'app-post-form',
  template: `
    <div class="max-w-2xl mx-auto px-4 py-6">
      <a routerLink="/community" class="text-sm text-gray-500 hover:underline">{{ '← Back to community' | t }}</a>
      <h1 class="text-2xl font-bold text-gray-800 mt-2 mb-4">{{ 'Create a post' | t }}</h1>

      <!-- not allowed to post -->
      <div *ngIf="cs.cannotPostReason" class="p-4 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-800">
        {{ cs.cannotPostReason | t }}
      </div>

      <!-- the form -->
      <div *ngIf="!cs.cannotPostReason" class="bg-white rounded-xl border border-gray-200 p-4 md:p-6 flex flex-col gap-4">

        <label class="flex flex-col gap-1">
          <span class="text-sm font-medium text-gray-700">{{ 'Forum / topic' | t }}</span>
          <select [(ngModel)]="category" class="border border-gray-300 rounded-lg px-3 min-h-[44px] bg-white">
            <option *ngFor="let c of categories" [value]="c.key">{{ c.label | t }}</option>
          </select>
        </label>

        <label class="flex flex-col gap-1">
          <span class="text-sm font-medium text-gray-700">{{ 'Title' | t }}</span>
          <input type="text" [(ngModel)]="title" maxlength="150" [placeholder]="'e.g. Overnight Bangalore → Goa bus: what to expect' | t"
                 class="border border-gray-300 rounded-lg px-3 min-h-[44px]">
        </label>

        <label class="flex flex-col gap-1">
          <span class="text-sm font-medium text-gray-700">{{ 'Your story or tip' | t }}</span>
          <textarea [(ngModel)]="body" rows="7" maxlength="5000" [placeholder]="'Share your journey, tips for other travelers...' | t"
                    class="border border-gray-300 rounded-lg px-3 py-2"></textarea>
          <span class="text-xs text-gray-400 text-right">{{ body.length }}/5000</span>
        </label>

        <div class="flex flex-col gap-2">
          <span class="text-sm font-medium text-gray-700">{{ 'Photo (optional)' | t }}</span>
          <input #photo type="file" accept="image/*" (change)="onFile($event)" class="text-sm">
          <div *ngIf="preview" class="relative w-full max-w-sm">
            <img [src]="preview" [alt]="'Selected photo preview' | t" class="rounded-lg w-full object-cover">
            <button type="button" (click)="removePhoto(photo)"
                    class="absolute top-2 right-2 bg-white/90 rounded-full px-3 py-1 text-sm shadow">{{ 'Remove' | t }}</button>
          </div>
        </div>

        <div *ngIf="error" class="p-3 rounded-lg bg-red-50 border border-red-300 text-red-700 text-sm">{{ error | t }}</div>

        <button type="button" (click)="submit()" [disabled]="busy"
                class="min-h-[48px] rounded-lg bg-[#d84e55] text-white font-medium hover:opacity-90 disabled:opacity-50">
          {{ (busy ? 'Posting…' : 'Publish post') | t }}
        </button>
      </div>
    </div>
  `
})
export class PostFormComponent {
  categories = COMMUNITY_CATEGORIES;
  category: string = 'routes';
  title: string = '';
  body: string = '';
  file: File | null = null;
  preview: string = '';
  busy: boolean = false;
  error: string = '';

  constructor(public cs: CommunityService, private router: Router) {}

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const chosen = input.files && input.files.length > 0 ? input.files[0] : null;
    this.error = '';
    if (!chosen) {
      this.removePhoto(input);
      return;
    }
    if (!chosen.type.startsWith('image/')) {
      this.error = 'Please choose an image file (JPG, PNG...).';
      this.removePhoto(input);
      return;
    }
    if (chosen.size > 5 * 1024 * 1024) {
      this.error = 'The photo must be smaller than 5 MB.';
      this.removePhoto(input);
      return;
    }
    this.file = chosen;
    this.preview = URL.createObjectURL(chosen);
  }

  removePhoto(input: HTMLInputElement): void {
    input.value = '';
    this.file = null;
    this.preview = '';
  }

  submit(): void {
    this.error = '';
    if (this.title.trim().length < 3) {
      this.error = 'Please write a title (at least 3 characters).';
      return;
    }
    if (this.body.trim().length < 10) {
      this.error = 'Please write a little more (at least 10 characters).';
      return;
    }
    if (this.file && !this.cs.photoUploadReady) {
      this.error = 'Photo upload is not set up yet. Remove the photo, or set up Cloudinary (see the guide).';
      return;
    }

    this.busy = true;
    if (this.file) {
      this.cs.uploadPhoto(this.file).subscribe({
        next: (result) => this.save(result.secure_url),
        error: () => {
          this.busy = false;
          this.error = 'The photo could not be uploaded. Please check your Cloudinary settings and try again.';
        },
      });
    } else {
      this.save('');
    }
  }

  private save(imageUrl: string): void {
    this.cs.createPost({
      title: this.title.trim(),
      body: this.body.trim(),
      category: this.category,
      imageUrl: imageUrl,
    }).subscribe({
      next: (post) => this.router.navigate(['/community/post', post._id]),
      error: (e) => {
        this.busy = false;
        this.error = this.cs.errorText(e);
      },
    });
  }
}
