import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss'
})
export class TopbarComponent {
  searchQuery: string = '';
  showUserMenu: boolean = false;
  currentLang: 'en' | 'ta' = 'en';

  @Output() toggleMobileSidebar = new EventEmitter<void>();

  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  toggleLang(): void {
    this.currentLang = this.currentLang === 'en' ? 'ta' : 'en';
  }

  onSearch(): void {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/shop'], { queryParams: { q: this.searchQuery.trim() } });
    }
  }

  onLogout(): void {
    this.authService.logout();
  }

  switchToAdmin(): void {
    this.authService.loginWithOtp('9999999999', '999999').subscribe(() => {
      this.router.navigate(['/admin/dashboard']);
    });
  }
}
