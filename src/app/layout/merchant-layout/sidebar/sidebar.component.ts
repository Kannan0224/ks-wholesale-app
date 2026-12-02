import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, IndianCurrencyPipe],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  @Input() cartCount: number = 3;
  @Input() mobileOpen: boolean = false;
  @Output() closeMobile = new EventEmitter<void>();

  navItems = [
    { label: 'Home', route: '/home', icon: 'pi-home' },
    { label: 'Shop', route: '/shop', icon: 'pi-shop' },
    { label: 'Cart', route: '/cart', icon: 'pi-shopping-bag', hasBadge: true },
    { label: 'Orders', route: '/orders', icon: 'pi-list' },
    { label: 'Account', route: '/account', icon: 'pi-user' }
  ];

  constructor(public authService: AuthService) {}
}
