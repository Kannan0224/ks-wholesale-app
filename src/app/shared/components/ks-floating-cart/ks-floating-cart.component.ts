import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { IndianCurrencyPipe } from '../../pipes/indian-currency.pipe';

@Component({
  selector: 'app-ks-floating-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, IndianCurrencyPipe],
  templateUrl: './ks-floating-cart.component.html',
  styleUrl: './ks-floating-cart.component.scss'
})
export class KsFloatingCartComponent implements OnInit, OnDestroy {
  cartCount = signal<number>(0);
  cartTotal = signal<number>(0);
  showFloatingCart = signal<boolean>(true);
  private sub = new Subscription();

  constructor(
    private dataService: DataService,
    private router: Router
  ) {}

  private updateVisibility(url: string): void {
    const hideOnRoutes = ['/cart', '/orders', '/credit-ledger', '/account'];
    this.showFloatingCart.set(!hideOnRoutes.some(r => url.includes(r)));
  }

  ngOnInit(): void {
    this.updateVisibility(this.router.url);

    // Listen to route changes
    this.sub.add(
      this.router.events.pipe(
        filter(event => event instanceof NavigationEnd)
      ).subscribe((event: any) => {
        this.updateVisibility(event.urlAfterRedirects || '');
      })
    );

    // Listen to cart changes dynamically
    this.sub.add(
      this.dataService.cart$.subscribe(cart => {
        this.cartCount.set(cart.itemCount || cart.items.length);
        this.cartTotal.set(cart.total || 0);
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
