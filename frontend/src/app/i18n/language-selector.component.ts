import { Component } from '@angular/core';
import { I18nService } from './i18n.service';

// The language drop-down shown in the navbar
@Component({
  selector: 'app-language-selector',
  template: `
    <label class="flex items-center gap-1">
      <span class="sr-only">{{ 'Language' | t }}</span>
      <i class="fa-solid fa-language text-[#4a4a4a] text-xl" aria-hidden="true"></i>
      <select [ngModel]="i18n.lang" (ngModelChange)="i18n.setLang($event)"
              [attr.aria-label]="'Language' | t"
              class="border border-gray-300 rounded-lg px-1 md:px-2 h-8 md:h-10 bg-white text-xs md:text-base">
        <option *ngFor="let l of i18n.languages" [value]="l.code">{{ l.name }}</option>
      </select>
    </label>
  `
})
export class LanguageSelectorComponent {
  constructor(public i18n: I18nService) {}
}
