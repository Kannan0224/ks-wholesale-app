import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of, tap, throwError } from 'rxjs';
import {
  AdminCreateOrderInput,
  AdminOverview,
  AdminProductInput,
  CreateMerchantInput,
  CreateOfferInput,
  MerchantAccount,
  MerchantFilter,
  MerchantLedgerEntry,
  MerchantProfileResponse,
  OfferFilter,
  RecordLedgerInput,
  SpecialOffer,
  UpdateOfferInput,
} from '../models/admin.model';
import { Cart, CartItem } from '../models/cart.model';
import { Order, OrderFilter, OrderPage, OrderStatus } from '../models/order.model';
import { Category, Product, ProductFilter, ProductPage } from '../models/product.model';
import { LoginResponse, MerchantSummary, SignupRequest, User, UserAddress, UserAddressInput } from '../models/user.model';
import { environment } from '../../../environments/environment';
import { sanitizeImageUrl } from '../utils/security.util';
import { AuthService } from '../auth/auth.service';
import { DataService, PlaceOrderOptions } from './data.service';

@Injectable({ providedIn: 'root' })
export class ApiDataService extends DataService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private platformId = inject(PLATFORM_ID);

  private readonly emptyCart: Cart = {
    items: [],
    itemCount: 0,
    subtotal: 0,
    cgst: 0,
    sgst: 0,
    totalGst: 0,
    deliveryFreight: 0,
    total: 0,
    khataAvailable: 0,
    khataUtilizationPct: 0,
  };

  private cartSubject = new BehaviorSubject<Cart>(this.emptyCart);
  cart$ = this.cartSubject.asObservable();

  private favourites = new Set<string>();

  private get apiRoot(): string {
    return isPlatformBrowser(this.platformId) ? environment.apiBaseUrl : environment.serverApiBaseUrl;
  }

  private resolveImageUrl = (url?: string): string => {
    return sanitizeImageUrl(url, environment.apiOrigin);
  };

  private normalizeProduct = (p: Product): Product => ({
    ...p,
    imageUrl: this.resolveImageUrl(p.imageUrl),
    wholesaleRate: p.sellingPrice ?? p.wholesaleRate,
    isFavourite: this.favourites.has(p.id),
  });

  // --- Auth ---

  sendOtp(
    phone: string,
    options?: { email?: string; purpose?: 'signup' | 'login' | 'reset' }
  ): Observable<{ sent: boolean; expiresIn: number; delivery?: string; maskedEmail?: string }> {
    return this.auth.sendOtp(phone, options);
  }

  signup(payload: SignupRequest): Observable<LoginResponse> {
    return this.auth.signup(payload);
  }

  loginWithOtp(phone: string, otp: string): Observable<LoginResponse> {
    return this.auth.loginWithOtp(phone, otp);
  }

  loginWithPassword(identifier: string, password: string): Observable<LoginResponse> {
    return this.auth.loginWithPassword(identifier, password);
  }

  resetPassword(phone: string, otp: string, newPassword: string): Observable<LoginResponse> {
    return this.auth.resetPassword(phone, otp, newPassword);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ updated: boolean }> {
    return this.auth.changePassword(currentPassword, newPassword);
  }

  getCurrentUser(): Observable<User> {
    return this.http.get<{ user: User; merchant?: MerchantSummary }>(`${this.apiRoot}/auth/me`).pipe(
      tap((r) => {
        if (r.merchant) {
          this.auth.setMerchantSummary(r.merchant);
        }
      }),
      map((r) => r.user)
    );
  }

  updateProfile(patch: Partial<Pick<User, 'name' | 'city' | 'language' | 'whatsappAlerts'>>): Observable<User> {
    return this.auth.updateProfile(patch).pipe(map((r) => r.user));
  }

  // --- Saved Delivery Addresses ---

  getAddresses(): Observable<UserAddress[]> {
    return this.http.get<{ items: UserAddress[] }>(`${this.apiRoot}/addresses`).pipe(
      map((res) => res.items || [])
    );
  }

  createAddress(input: UserAddressInput): Observable<UserAddress> {
    return this.http.post<{ address: UserAddress }>(`${this.apiRoot}/addresses`, input).pipe(
      map((res) => res.address),
      tap((addr) => {
        if (addr.isDefault) {
          this.auth.syncPrimaryAddress(addr);
        }
      })
    );
  }

  updateAddress(id: string, patch: Partial<UserAddressInput>): Observable<UserAddress> {
    return this.http.patch<{ address: UserAddress }>(`${this.apiRoot}/addresses/${id}`, patch).pipe(
      map((res) => res.address),
      tap((addr) => {
        if (addr.isDefault) {
          this.auth.syncPrimaryAddress(addr);
        }
      })
    );
  }

  setDefaultAddress(id: string): Observable<UserAddress> {
    return this.http.patch<{ address: UserAddress }>(`${this.apiRoot}/addresses/${id}/default`, {}).pipe(
      map((res) => res.address),
      tap((addr) => this.auth.syncPrimaryAddress(addr))
    );
  }

  deleteAddress(id: string): Observable<void> {
    return this.http.delete<{ deleted: boolean }>(`${this.apiRoot}/addresses/${id}`).pipe(
      map(() => void 0)
    );
  }

  // --- Catalog ---

  getCategories(): Observable<Category[]> {
    return this.http.get<{ items: Category[] }>(`${this.apiRoot}/categories`).pipe(
      map((res) => res.items || []),
      catchError((err) => {
        if (!isPlatformBrowser(this.platformId)) {
          return of([]);
        }
        return throwError(() => err);
      })
    );
  }

  getProducts(filters?: ProductFilter): Observable<ProductPage> {
    let params = new HttpParams();
    if (filters?.category) params = params.set('category', filters.category);
    if (filters?.search) params = params.set('q', filters.search);
    if (filters?.inStockOnly) params = params.set('inStock', 'true');
    if (filters?.featured) params = params.set('featured', 'true');
    if (filters?.sortBy) params = params.set('sort', filters.sortBy);
    if (filters?.page) params = params.set('page', String(filters.page));
    if (filters?.pageSize) params = params.set('pageSize', String(filters.pageSize));

    return this.http.get<ProductPage>(`${this.apiRoot}/products`, { params }).pipe(
      map((res) => ({
        ...res,
        items: (res.items || []).map(this.normalizeProduct),
      })),
      catchError((err) => {
        if (!isPlatformBrowser(this.platformId)) {
          return of({ items: [], total: 0, page: 1, pageSize: filters?.pageSize || 20 });
        }
        return throwError(() => err);
      })
    );
  }

  getProductDetail(id: string): Observable<Product> {
    return this.http.get<{ product: Product }>(`${this.apiRoot}/products/${id}`).pipe(
      map((res) => this.normalizeProduct(res.product))
    );
  }

  getFeaturedProducts(): Observable<Product[]> {
    return this.getProducts({ featured: true, pageSize: 12 }).pipe(map((p) => p.items));
  }

  toggleFavourite(productId: string): Observable<void> {
    if (this.favourites.has(productId)) {
      this.favourites.delete(productId);
    } else {
      this.favourites.add(productId);
    }
    return of(void 0);
  }

  // --- Cart (Session In-Memory) ---

  getCart(): Observable<Cart> {
    return of(this.cartSubject.value);
  }

  private matchesCartLine(item: CartItem, productId: string, variantId?: string): boolean {
    if (item.productId !== productId) return false;
    if (variantId !== undefined) {
      return (item.variantId || '') === (variantId || '');
    }
    return (item.variantId || '') === '' || !this.cartSubject.value.items.some((x) => x.productId === productId && (x.variantId || '') === '');
  }

  addToCart(item: CartItem): Observable<Cart> {
    const items = [...this.cartSubject.value.items];
    const idx = items.findIndex((x) => x.productId === item.productId && (x.variantId || '') === (item.variantId || ''));
    if (idx > -1) {
      const qty = items[idx].qty + item.qty;
      items[idx] = {
        ...items[idx],
        qty,
        lineTotal: Math.round(qty * items[idx].rate * 100) / 100,
      };
    } else {
      items.push({
        ...item,
        lineTotal: Math.round(item.qty * item.rate * 100) / 100,
      });
    }
    return of(this.recalculateCart(items));
  }

  updateCartItem(productId: string, qty: number, variantId?: string): Observable<Cart> {
    if (qty <= 0) {
      return this.removeFromCart(productId, variantId);
    }
    const items = this.cartSubject.value.items.map((x) =>
      this.matchesCartLine(x, productId, variantId)
        ? { ...x, qty, lineTotal: Math.round(qty * x.rate * 100) / 100 }
        : x
    );
    return of(this.recalculateCart(items));
  }

  removeFromCart(productId: string, variantId?: string): Observable<Cart> {
    const items = this.cartSubject.value.items.filter((x) => !this.matchesCartLine(x, productId, variantId));
    return of(this.recalculateCart(items));
  }

  clearCart(): Observable<Cart> {
    return of(this.recalculateCart([]));
  }

  private recalculateCart(items: CartItem[]): Cart {
    const itemCount = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = Math.round(items.reduce((sum, i) => sum + i.lineTotal, 0) * 100) / 100;
    const deliveryFreight = subtotal > 0 && subtotal < 999 ? 49 : 0;
    const updated: Cart = {
      ...this.emptyCart,
      items,
      itemCount,
      subtotal,
      deliveryFreight,
      total: Math.round((subtotal + deliveryFreight) * 100) / 100,
    };
    this.cartSubject.next(updated);
    return updated;
  }

  // --- Orders (User) ---

  placeOrder(options: PlaceOrderOptions): Observable<Order> {
    const items = this.cartSubject.value.items.map((i) => ({
      productId: i.productId,
      ...(i.variantId ? { variantId: i.variantId } : {}),
      qty: i.qty,
    }));
    return this.http
      .post<{ order: Order }>(`${this.apiRoot}/orders`, {
        items,
        paymentMode: options.paymentMode,
        dispatchSlot: options.dispatchSlot,
        ...(options.addressId ? { addressId: options.addressId } : {}),
        deliveryAddress: options.deliveryAddress,
      })
      .pipe(
        map((res) => res.order),
        tap(() => this.recalculateCart([]))
      );
  }

  getOrders(filter?: OrderFilter): Observable<OrderPage> {
    let params = new HttpParams();
    if (filter?.status) params = params.set('status', filter.status);
    return this.http.get<OrderPage>(`${this.apiRoot}/orders`, { params });
  }

  getOrderDetail(id: string): Observable<Order> {
    return this.http.get<{ order: Order }>(`${this.apiRoot}/orders/${id}`).pipe(map((r) => r.order));
  }

  reorderFromOrder(orderId: string): Observable<Cart> {
    return this.getOrderDetail(orderId).pipe(
      map((order) => {
        const cartItems: CartItem[] = order.items.map((i) => ({
          productId: i.productId,
          ...(i.variantId ? { variantId: i.variantId } : {}),
          sku: i.sku,
          nameEn: i.nameEn,
          nameTa: '',
          brand: 'Jivena Selected',
          imageUrl: i.imageUrl,
          packUnit: i.packUnit,
          qty: i.qty,
          rate: i.unitPrice,
          mrp: i.mrp,
          gstSlab: 0,
          gstAmount: 0,
          lineTotal: i.lineTotal,
          tierLabel: 'Offer Price',
          hsn: '',
        }));
        return this.recalculateCart(cartItems);
      })
    );
  }

  // --- Admin Overview & Monthly Orders ---

  getAdminOverview(): Observable<AdminOverview> {
    return this.http.get<AdminOverview>(`${this.apiRoot}/admin/overview`);
  }

  getAdminOrders(filter?: OrderFilter): Observable<OrderPage> {
    let params = new HttpParams();
    if (filter?.month) params = params.set('month', filter.month);
    if (filter?.buyerType) params = params.set('buyerType', filter.buyerType);
    if (filter?.status) params = params.set('status', filter.status);
    if (filter?.search) params = params.set('q', filter.search);
    return this.http.get<OrderPage>(`${this.apiRoot}/admin/orders`, { params });
  }

  createAdminOrder(input: AdminCreateOrderInput): Observable<Order> {
    return this.http.post<{ order: Order }>(`${this.apiRoot}/admin/orders`, input).pipe(map((r) => r.order));
  }

  updateOrderStatus(orderId: string, status: OrderStatus): Observable<Order> {
    return this.http
      .patch<{ order: Order }>(`${this.apiRoot}/admin/orders/${orderId}/status`, { status })
      .pipe(map((r) => r.order));
  }

  // --- Admin Products ---

  uploadProductImage(file: File): Observable<{ imageUrl: string }> {
    const form = new FormData();
    form.append('image', file);
    return this.http.post<{ imageUrl: string }>(`${this.apiRoot}/admin/uploads`, form).pipe(
      map((res) => ({ imageUrl: this.resolveImageUrl(res.imageUrl) }))
    );
  }

  createAdminProduct(input: AdminProductInput): Observable<Product> {
    return this.http
      .post<{ product: Product }>(`${this.apiRoot}/admin/products`, input)
      .pipe(map((r) => this.normalizeProduct(r.product)));
  }

  updateAdminProduct(id: string, input: AdminProductInput): Observable<Product> {
    return this.http
      .patch<{ product: Product }>(`${this.apiRoot}/admin/products/${id}`, input)
      .pipe(map((r) => this.normalizeProduct(r.product)));
  }

  deleteAdminProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiRoot}/admin/products/${id}`);
  }

  // --- Admin Merchants & Debt Ledger ---

  getMerchants(filter?: MerchantFilter): Observable<{ items: MerchantAccount[]; total: number }> {
    let params = new HttpParams();
    if (filter?.search) params = params.set('q', filter.search);
    if (filter?.status) params = params.set('status', filter.status);
    return this.http.get<{ items: MerchantAccount[]; total: number }>(`${this.apiRoot}/admin/merchants`, { params });
  }

  createMerchant(input: CreateMerchantInput): Observable<MerchantAccount> {
    return this.http
      .post<{ merchant: MerchantAccount }>(`${this.apiRoot}/admin/merchants`, input)
      .pipe(map((r) => r.merchant));
  }

  updateMerchant(
    id: string,
    patch: Partial<Pick<MerchantAccount, 'creditLimit' | 'status' | 'notes'>>
  ): Observable<MerchantAccount> {
    return this.http
      .patch<{ merchant: MerchantAccount }>(`${this.apiRoot}/admin/merchants/${id}`, patch)
      .pipe(map((r) => r.merchant));
  }

  getMerchantLedger(merchantId: string): Observable<MerchantLedgerEntry[]> {
    return this.http
      .get<{ items: MerchantLedgerEntry[] }>(`${this.apiRoot}/admin/merchants/${merchantId}/ledger`)
      .pipe(map((r) => r.items));
  }

  recordMerchantLedger(
    merchantId: string,
    entry: RecordLedgerInput
  ): Observable<{ merchant: MerchantAccount; entry: MerchantLedgerEntry }> {
    return this.http.post<{ merchant: MerchantAccount; entry: MerchantLedgerEntry }>(
      `${this.apiRoot}/admin/merchants/${merchantId}/ledger`,
      entry
    );
  }

  // --- Merchant Self-Service & Admin Scoped Special Offers ---

  getMerchantProfile(): Observable<MerchantProfileResponse> {
    return this.http.get<MerchantProfileResponse>(`${this.apiRoot}/merchant/profile`).pipe(
      tap((res) => this.auth.setMerchantSummary(res.merchant))
    );
  }

  getAdminUsers(search?: string): Observable<User[]> {
    let params = new HttpParams();
    if (search) params = params.set('q', search);
    return this.http.get<{ items: User[] }>(`${this.apiRoot}/admin/users`, { params }).pipe(
      map((r) => r.items || [])
    );
  }

  getSpecialOffers(filter?: OfferFilter): Observable<{ items: SpecialOffer[]; total: number }> {
    let params = new HttpParams();
    if (filter?.scope) params = params.set('scope', filter.scope);
    if (filter?.productId) params = params.set('productId', filter.productId);
    if (filter?.targetId) params = params.set('targetId', filter.targetId);
    if (filter?.activeOnly) params = params.set('active', 'true');
    if (filter?.search) params = params.set('q', filter.search);
    return this.http.get<{ items: SpecialOffer[]; total: number }>(`${this.apiRoot}/admin/offers`, { params });
  }

  upsertSpecialOffer(input: CreateOfferInput): Observable<SpecialOffer> {
    return this.http
      .post<{ offer: SpecialOffer }>(`${this.apiRoot}/admin/offers`, input)
      .pipe(map((r) => r.offer));
  }

  updateSpecialOffer(id: string, patch: UpdateOfferInput): Observable<SpecialOffer> {
    return this.http
      .patch<{ offer: SpecialOffer }>(`${this.apiRoot}/admin/offers/${id}`, patch)
      .pipe(map((r) => r.offer));
  }

  deleteSpecialOffer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiRoot}/admin/offers/${id}`);
  }
}
