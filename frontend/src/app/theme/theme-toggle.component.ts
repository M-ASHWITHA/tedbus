import { Component } from '@angular/core';
import { ThemeService } from './theme.service';

// The sun / moon button shown in the navbar
@Component({
  selector: 'app-theme-toggle',
  template: `
    <button type="button" (click)="theme.toggle()" role="switch" [attr.aria-checked]="theme.isDark"
            [attr.aria-label]="(theme.isDark ? 'Switch to light mode' : 'Switch to dark mode') | t"
            [title]="(theme.isDark ? 'Switch to light mode' : 'Switch to dark mode') | t"
            class="theme-toggle-btn flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full border border-gray-300 bg-white text-[#4a4a4a] hover:bg-gray-100">
      <i class="fa-solid text-base md:text-lg" [ngClass]="theme.isDark ? 'fa-sun' : 'fa-moon'" aria-hidden="true"></i>
    </button>
  `
})
export class ThemeToggleComponent {
  constructor(public theme: ThemeService) {}
}
