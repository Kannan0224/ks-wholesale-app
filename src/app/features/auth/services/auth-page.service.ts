import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthPageService {
  currentLanguage = signal<'en' | 'ta'>('en');

  toggleLanguage(): void {
    const next = this.currentLanguage() === 'en' ? 'ta' : 'en';
    this.currentLanguage.set(next);
  }
}
