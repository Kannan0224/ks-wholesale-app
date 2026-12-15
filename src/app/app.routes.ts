import { Routes } from '@angular/router';
import { AuthLayoutComponent } from './features/auth/layouts/auth-layout/auth-layout.component';
import { LoginComponent } from './features/auth/pages/login/login.component';
import { MerchantLayoutComponent } from './layout/merchant-layout/merchant-layout.component';
import { HomeComponent } from './features/home/pages/home/home.component';
import { ShopListComponent } from './features/shop/pages/shop-list/shop-list.component';
import { ProductDetailComponent } from './features/shop/pages/product-detail/product-detail.component';
import { CartComponent } from './features/merchant/cart/cart.component';
import { OrdersComponent } from './features/merchant/orders/orders.component';
import { AccountComponent } from './features/merchant/account/account.component';
import { AdminDashboardComponent } from './features/admin/dashboard/admin-dashboard.component';
import { adminGuard, authGuard, noAuthGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'shop',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: [noAuthGuard],
    children: [
      {
        path: 'login',
        component: LoginComponent,
        title: 'Sign In | Jivena',
      },
      {
        path: 'register',
        component: LoginComponent,
        data: { mode: 'signup' },
        title: 'Create Account | Jivena',
      },
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    component: MerchantLayoutComponent,
    children: [
      {
        path: 'home',
        component: HomeComponent,
        title: 'Home | Jivena',
      },
      {
        path: 'shop',
        component: ShopListComponent,
        title: 'Shop Catalog | Jivena',
      },
      {
        path: 'shop/product/:id',
        component: ProductDetailComponent,
        title: 'Product Details | Jivena',
      },
      {
        path: 'cart',
        component: CartComponent,
        title: 'Shopping Cart | Jivena',
      },
      {
        path: 'orders',
        component: OrdersComponent,
        canActivate: [authGuard],
        title: 'My Orders | Jivena',
      },
      {
        path: 'orders/:id',
        component: OrdersComponent,
        canActivate: [authGuard],
        title: 'Order Details | Jivena',
      },
      {
        path: 'account',
        component: AccountComponent,
        canActivate: [authGuard],
        title: 'My Account | Jivena',
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    children: [
      {
        path: 'dashboard',
        component: AdminDashboardComponent,
        title: 'Admin Dashboard | Jivena',
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: 'offline',
    loadComponent: () =>
      import('./features/errors/pages/error-page/error-page.component').then((m) => m.ErrorPageComponent),
    data: { code: 'offline' },
    title: 'Offline | Jivena',
  },
  {
    path: 'error/:code',
    loadComponent: () =>
      import('./features/errors/pages/error-page/error-page.component').then((m) => m.ErrorPageComponent),
    title: 'Status | Jivena',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/pages/error-page/error-page.component').then((m) => m.ErrorPageComponent),
    data: { code: '404' },
    title: 'Page Not Found | Jivena',
  },
];
