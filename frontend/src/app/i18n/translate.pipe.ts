import { Pipe, PipeTransform } from '@angular/core';
import { notifText } from './notification-text';
import { I18nService } from './i18n.service';

// {{ 'Bus Tickets' | t }}            -> the text in the chosen language
// {{ 'Hello {name}' | t:{name: x} }} -> with values filled in
// pure:false makes the text update the moment the language is switched (no page reload)
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  constructor(private i18n: I18nService) {}
  transform(key: any, params?: { [name: string]: any }): string {
    return this.i18n.t(key, params);
  }
}

// {{ value | tdate:'medium' }}  -> a date written in the chosen language
@Pipe({ name: 'tdate', pure: false })
export class TdatePipe implements PipeTransform {
  constructor(private i18n: I18nService) {}
  transform(value: any, style: string = 'medium'): string {
    return this.i18n.formatDate(value, style);
  }
}

// {{ n | ntext:'title' }}  -> a stored notification's title/message in the chosen language
@Pipe({ name: 'ntext', pure: false })
export class NotifTextPipe implements PipeTransform {
  constructor(private i18n: I18nService) {}
  transform(n: any, part: 'title' | 'message'): string {
    return notifText(n, part, this.i18n.lang);
  }
}
