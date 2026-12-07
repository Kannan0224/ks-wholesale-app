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
        title: 'Sign In | KS Store',
      },
      {
        path: 'register',
        component: LoginComponent,
        data: { mode: 'signup' },
        title: 'Create Account | KS Store',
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
        title: 'Home | KS Store',
      },
      {
        path: 'shop',
        component: ShopListComponent,
        title: 'Shop Catalog | KS Store',
      },
      {
        path: 'shop/product/:id',
        component: ProductDetailComponent,
        title: 'Product Details | KS Store',
      },
      {
        path: 'cart',
        component: CartComponent,
        title: 'Shopping Cart | KS Store',
      },
      {
        path: 'orders',
        component: OrdersComponent,
        canActivate: [authGuard],
        title: 'My Orders | KS Store',
      },
      {
        path: 'orders/:id',
        component: OrdersComponent,
        canActivate: [authGuard],
        title: 'Order Details | KS Store',
      },
      {
        path: 'account',
        component: AccountComponent,
        canActivate: [authGuard],
        title: 'My Account | KS Store',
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
        title: 'Admin Dashboard | KS Store',
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'shop',
  },
];
