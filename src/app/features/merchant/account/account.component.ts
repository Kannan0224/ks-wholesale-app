import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { DataService } from '../../../core/services/data.service';
import { User } from '../../../core/models/user.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, RouterModule, IndianCurrencyPipe],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss'
})
export class AccountComponent implements OnInit {
  user = signal<User | null>(null);
  isLoading = signal<boolean>(true);
  whatsappAlerts = signal<boolean>(true);
  selectedLang = signal<'en' | 'ta'>('en');

  constructor(
    public authService: AuthService,
    private dataService: DataService
  ) {}

  ngOnInit(): void {
    const cur = this.authService.currentUser();
    if (cur) {
      this.user.set(cur);
      this.whatsappAlerts.set(cur.whatsappAlerts ?? true);
      this.selectedLang.set(cur.language || 'en');
      this.isLoading.set(false);
    } else {
      this.dataService.getCurrentUser().subscribe({
        next: (u) => {
          this.user.set(u);
          this.whatsappAlerts.set(u.whatsappAlerts ?? true);
          this.selectedLang.set(u.language || 'en');
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
    }
  }

  toggleWhatsapp(): void {
    const newVal = !this.whatsappAlerts();
    this.whatsappAlerts.set(newVal);
    this.dataService.updateWhatsappAlerts(newVal).subscribe();
  }

  setLang(lang: 'en' | 'ta'): void {
    this.selectedLang.set(lang);
    this.dataService.updateLanguage(lang).subscribe();
  }

  logout(): void {
    this.authService.logout();
  }
}
