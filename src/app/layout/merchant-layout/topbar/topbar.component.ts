import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthModalService } from '../../../core/auth/auth-modal.service';
import { JivenaMarkComponent } from '../../../shared/components/jivena-mark/jivena-mark.component';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterModule, JivenaMarkComponent],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss',
})
export class TopbarComponent {
  showUserMenu = false;
  currentLang: 'en' | 'ta' = 'en';

  @Input() mobileSidebarOpen = false;
  @Output() toggleMobileSidebar = new EventEmitter<void>();

  constructor(
    public authService: AuthService,
    private authModal: AuthModalService
  ) {}

  openLoginModal(): void {
    this.authModal.open();
  }

  toggleLang(): void {
    this.currentLang = this.currentLang === 'en' ? 'ta' : 'en';
  }

  onLogout(): void {
    this.showUserMenu = false;
    this.authService.logout();
  }
}
