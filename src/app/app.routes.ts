import { Routes } from '@angular/router';
import { AuthLayoutComponent } from './features/auth/layouts/auth-layout/auth-layout.component';
import { LoginComponent } from './features/auth/pages/login/login.component';
import { Step1OwnerComponent } from './features/auth/pages/register/step1-owner/step1-owner.component';
import { Step2StoreComponent } from './features/auth/pages/register/step2-store/step2-store.component';
import { Step3DocsComponent } from './features/auth/pages/register/step3-docs/step3-docs.component';
import { ApplicationReceivedComponent } from './features/auth/pages/register/application-received/application-received.component';

import { MerchantLayoutComponent } from './layout/merchant-layout/merchant-layout.component';
import { HomeComponent } from './features/home/pages/home/home.component';
import { ShopListComponent } from './features/shop/pages/shop-list/shop-list.component';
import { ProductDetailComponent } from './features/shop/pages/product-detail/product-detail.component';
import { CartComponent } from './features/merchant/cart/cart.component';
import { OrdersComponent } from './features/merchant/orders/orders.component';
import { AccountComponent } from './features/merchant/account/account.component';
import { CreditLedgerComponent } from './features/merchant/credit-ledger/credit-ledger.component';
import { AdminDashboardComponent } from './features/admin/dashboard/admin-dashboard.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'auth/login',
    pathMatch: 'full'
  },
  {
    path: 'auth',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      },
      {
        path: 'login',
        component: LoginComponent,
        title: 'Kirana Merchant Login | KS Wholesale'
      },
      {
        path: 'register',
        children: [
          {
            path: '',
            redirectTo: 'step1',
            pathMatch: 'full'
          },
          {
            path: 'step1',
            component: Step1OwnerComponent,
            title: 'Register Step 1: Owner Info | KS Wholesale'
          },
          {
            path: 'step2',
            component: Step2StoreComponent,
            title: 'Register Step 2: Store Details | KS Wholesale'
          },
          {
            path: 'step3',
            component: Step3DocsComponent,
            title: 'Register Step 3: Verification | KS Wholesale'
          },
          {
            path: 'application-received',
            component: ApplicationReceivedComponent,
            title: 'Application Received | KS Wholesale'
          }
        ]
      }
    ]
  },
  {
    path: '',
    component: MerchantLayoutComponent,
    children: [
      {
        path: 'home',
        component: HomeComponent,
        title: 'Merchant Godown Dashboard | KS Wholesale'
      },
      {
        path: 'shop',
        component: ShopListComponent,
        title: 'Wholesale FMCG Godown Catalog | KS Wholesale'
      },
      {
        path: 'shop/product/:id',
        component: ProductDetailComponent,
        title: 'Wholesale Trade Specs & Tier Pricing | KS Wholesale'
      },
      {
        path: 'cart',
        component: CartComponent,
        title: 'Wholesale Cart & Dispatch | KS Wholesale'
      },
      {
        path: 'orders',
        component: OrdersComponent,
        title: 'Wholesale Orders & Invoices | KS Wholesale'
      },
      {
        path: 'account',
        component: AccountComponent,
        title: 'Merchant Profile & Settings | KS Wholesale'
      },
      {
        path: 'credit-ledger',
        component: CreditLedgerComponent,
        title: 'Khata Credit Ledger | KS Wholesale'
      }
    ]
  },
  {
    path: 'admin',
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        component: AdminDashboardComponent,
        title: 'Admin Operations Dashboard | KS Wholesale'
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'auth/login'
  }
];
