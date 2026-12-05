import { Component } from '@angular/core';
import { DateAdapter } from '@angular/material/core';
import { I18nService } from './i18n/i18n.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'frontend';

  constructor(private i18n: I18nService, private dateAdapter: DateAdapter<any>) {
    // the date-picker calendar (month and day names) follows the chosen language
    this.i18n.lang$.subscribe((code) => {
      try { this.dateAdapter.setLocale(code); } catch {}
    });
  }
}
