import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthModalService } from '../../../core/auth/auth-modal.service';
import { JivenaMarkComponent } from '../../../shared/components/jivena-mark/jivena-mark.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
  hasBadge?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, JivenaMarkComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  @Input() cartCount = 0;
  @Input() mobileOpen = false;
  @Output() closeMobile = new EventEmitter<void>();

  readonly storeNavItems: NavItem[] = [
    { label: 'Shop Catalog', route: '/shop', icon: 'pi-th-large', exact: true },
    { label: "Today's Deals", route: '/home', icon: 'pi-bolt' },
    { label: 'Shopping Cart', route: '/cart', icon: 'pi-shopping-cart', hasBadge: true },
  ];

  readonly accountNavItems: NavItem[] = [
    { label: 'My Orders', route: '/orders', icon: 'pi-box' },
    { label: 'Account Settings', route: '/account', icon: 'pi-user' },
  ];

  constructor(
    public authService: AuthService,
    private authModal: AuthModalService
  ) {}

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.mobileOpen) {
      this.closeMobile.emit();
    }
  }

  getUserInitials(name: string): string {
    const parts = (name || 'J').trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  openSignIn(): void {
    this.closeMobile.emit();
    this.authModal.open({
      mode: 'login',
      message: 'Sign in to checkout fast and track your orders.',
    });
  }

  onLogout(): void {
    this.closeMobile.emit();
    this.authService.logout();
  }
}
