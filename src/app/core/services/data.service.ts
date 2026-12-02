// src/app/core/services/data.service.ts
// Abstract contract — never changes.
// Swap MockDataService → ApiDataService in app.config.ts when backend is ready.
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LoginRequest, LoginResponse } from '../models/user.model';
import { Product, ProductFilter, ProductPage } from '../models/product.model';
import { Cart, CartItem } from '../models/cart.model';
import { Order, OrderFilter, OrderPage } from '../models/order.model';
import { KhataAccount, ClearDuesRequest } from '../models/khata.model';
import {
  AdminDashboard, Consignment, InventoryPage,
  InventoryFilter, RetailerAccount
} from '../models/admin.model';
import { User } from '../models/user.model';

@Injectable()
export abstract class DataService {
  // ── AUTH ──────────────────────────────────────────────────────
  abstract sendOtp(mobile: string): Observable<{ success: boolean }>;
  abstract verifyOtp(req: LoginRequest): Observable<LoginResponse>;
  abstract getCurrentUser(): Observable<User>;

  // ── PRODUCTS ──────────────────────────────────────────────────
  abstract getProducts(filters?: ProductFilter): Observable<ProductPage>;
  abstract getProductDetail(id: string): Observable<Product>;
  abstract getFeaturedProducts(): Observable<Product[]>;

  // ── CART ──────────────────────────────────────────────────────
  abstract cart$: Observable<Cart>;
  abstract getCart(): Observable<Cart>;
  abstract addToCart(item: CartItem): Observable<Cart>;
  abstract updateCartItem(productId: string, qty: number): Observable<Cart>;
  abstract removeFromCart(productId: string): Observable<Cart>;
  abstract clearCart(): Observable<void>;

  // ── CHECKOUT ──────────────────────────────────────────────────
  abstract placeOrder(cartId: string, options: PlaceOrderOptions): Observable<Order>;

  // ── ORDERS ────────────────────────────────────────────────────
  abstract getOrders(filters?: OrderFilter): Observable<OrderPage>;
  abstract getOrderDetail(id: string): Observable<Order>;
  abstract reorderFromOrder(orderId: string): Observable<Cart>;
  abstract submitIssue(orderId: string, issue: IssueReport): Observable<{ ticketId: string }>;

  // ── MY LIST ───────────────────────────────────────────────────
  abstract getMyList(): Observable<MyListItem[]>;
  abstract updateMyListItem(productId: string, qty: number): Observable<MyListItem[]>;
  abstract getFavourites(): Observable<Product[]>;
  abstract toggleFavourite(productId: string): Observable<void>;

  // ── CREDIT LEDGER ─────────────────────────────────────────────
  abstract getKhataAccount(): Observable<KhataAccount>;
  abstract clearDues(req: ClearDuesRequest): Observable<{ success: boolean }>;

  // ── ACCOUNT ───────────────────────────────────────────────────
  abstract getUserProfile(): Observable<User>;
  abstract updateLanguage(lang: 'en' | 'ta'): Observable<void>;
  abstract updateWhatsappAlerts(enabled: boolean): Observable<void>;
  abstract logout(): Observable<void>;

  // ── ADMIN: DASHBOARD ──────────────────────────────────────────
  abstract getAdminDashboard(): Observable<AdminDashboard>;

  // ── ADMIN: ORDERS ─────────────────────────────────────────────
  abstract getConsignments(filters?: ConsignmentFilter): Observable<ConsignmentPage>;
  abstract getConsignmentDetail(id: string): Observable<Consignment>;
  abstract updateConsignmentStatus(id: string, status: string): Observable<void>;

  // ── ADMIN: INVENTORY ──────────────────────────────────────────
  abstract getInventory(filters?: InventoryFilter): Observable<InventoryPage>;
  abstract createProduct(product: Partial<import('../models/admin.model').InventoryItem>): Observable<import('../models/admin.model').InventoryItem>;
  abstract updateProduct(id: string, product: Partial<import('../models/admin.model').InventoryItem>): Observable<import('../models/admin.model').InventoryItem>;

  // ── ADMIN: RETAILERS ──────────────────────────────────────────
  abstract getRetailers(filters?: RetailerFilter): Observable<RetailerPage>;
  abstract approveRetailer(id: string): Observable<void>;
  abstract rejectRetailer(id: string, reason: string): Observable<void>;
  abstract followUpRetailer(id: string, question: string): Observable<void>;
  abstract updateRetailerCreditLimit(id: string, limit: number): Observable<void>;
}

// ── Supporting types ─────────────────────────────────────────
export interface PlaceOrderOptions {
  deliveryAddressId: string;
  dispatchSlot: string;
  paymentMode: 'khata' | 'upi' | 'neft' | 'cod';
  notes?: string;
}

export interface IssueReport {
  productId: string;
  reason: string;
  qtyAffected: number;
  description?: string;
  photoBase64?: string;
}

export interface MyListItem {
  product: Product;
  qty: number;
  isSelected: boolean;
}

export interface ConsignmentFilter {
  status?: string;
  route?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ConsignmentPage {
  items: Consignment[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RetailerFilter {
  status?: string;
  search?: string;
  city?: string;
  page?: number;
  pageSize?: number;
}

export interface RetailerPage {
  items: RetailerAccount[];
  total: number;
  page: number;
  pageSize: number;
}
