import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthModalService } from '../../../core/auth/auth-modal.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss',
})
export class TopbarComponent {
  searchQuery = '';
  showUserMenu = false;
  currentLang: 'en' | 'ta' = 'en';

  @Input() mobileSidebarOpen = false;
  @Output() toggleMobileSidebar = new EventEmitter<void>();

  constructor(
    public authService: AuthService,
    private authModal: AuthModalService,
    private router: Router
  ) {}

  openLoginModal(): void {
    this.authModal.open();
  }

  toggleLang(): void {
    this.currentLang = this.currentLang === 'en' ? 'ta' : 'en';
  }

  onSearch(): void {
    this.router.navigate(['/shop'], {
      queryParams: this.searchQuery.trim() ? { q: this.searchQuery.trim() } : {},
    });
  }

  onLogout(): void {
    this.showUserMenu = false;
    this.authService.logout();
  }
}
