import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { TopbarComponent } from './topbar/topbar.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { BottomNavComponent } from './bottom-nav/bottom-nav.component';
import { KsFloatingCartComponent } from '../../shared/components/ks-floating-cart/ks-floating-cart.component';
import { KsAuthModalComponent } from '../../shared/components/ks-auth-modal/ks-auth-modal.component';
import { DataService } from '../../core/services/data.service';

@Component({
  selector: 'app-merchant-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    TopbarComponent,
    SidebarComponent,
    BottomNavComponent,
    KsFloatingCartComponent,
    KsAuthModalComponent
  ],
  templateUrl: './merchant-layout.component.html',
  styleUrl: './merchant-layout.component.scss'
})
export class MerchantLayoutComponent implements OnInit, OnDestroy {
  cartCount: number = 0;
  mobileSidebarOpen: boolean = false;
  private cartSub?: Subscription;

  constructor(private dataService: DataService) {}

  ngOnInit(): void {
    this.cartSub = this.dataService.cart$.subscribe(cart => {
      this.cartCount = cart.itemCount || cart.items.length;
    });
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
  }

  toggleMobileNav(): void {
    this.mobileSidebarOpen = !this.mobileSidebarOpen;
  }
}
