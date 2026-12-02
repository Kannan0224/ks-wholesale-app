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
  @Input() cartCount: number = 3;

  navItems = [
    { label: 'Home', route: '/home', icon: 'pi-home' },
    { label: 'Shop', route: '/shop', icon: 'pi-shop' },
    { label: 'Cart', route: '/cart', icon: 'pi-shopping-bag', hasBadge: true },
    { label: 'Orders', route: '/orders', icon: 'pi-list' },
    { label: 'Account', route: '/account', icon: 'pi-user' }
  ];
}
