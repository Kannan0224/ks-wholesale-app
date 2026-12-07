import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './bottom-nav.component.html',
  styleUrl: './bottom-nav.component.scss'
})
export class BottomNavComponent {
  @Input() cartCount: number = 0;

  navItems = [
    { label: 'Shop', route: '/shop', icon: 'pi-shop' },
    { label: 'Deals', route: '/home', icon: 'pi-bolt' },
    { label: 'Cart', route: '/cart', icon: 'pi-shopping-bag', hasBadge: true },
    { label: 'Orders', route: '/orders', icon: 'pi-list' },
    { label: 'Account', route: '/account', icon: 'pi-user' }
  ];
}
