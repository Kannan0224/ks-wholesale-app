import { Injectable } from '@angular/core';
import { Observable, of, throwError, BehaviorSubject } from 'rxjs';
import { delay } from 'rxjs/operators';
import {
  DataService, PlaceOrderOptions, IssueReport, MyListItem,
  ConsignmentFilter, ConsignmentPage, RetailerFilter, RetailerPage
} from './data.service';
import { User, LoginRequest, LoginResponse } from '../models/user.model';
import { Product, ProductFilter, ProductPage } from '../models/product.model';
import { Cart, CartItem } from '../models/cart.model';
import { Order, OrderFilter, OrderPage } from '../models/order.model';
import { KhataAccount, ClearDuesRequest } from '../models/khata.model';
import { AdminDashboard, Consignment, InventoryItem, InventoryFilter, InventoryPage } from '../models/admin.model';

import { MOCK_MERCHANT_USER, MOCK_ADMIN_USER } from '../../mock-data/auth/users.mock';
import { MOCK_PRODUCTS } from '../../mock-data/merchant/products.mock';
import { MOCK_CART } from '../../mock-data/merchant/cart.mock';
import { MOCK_ORDERS } from '../../mock-data/merchant/orders.mock';
import { MOCK_KHATA } from '../../mock-data/merchant/khata.mock';
import { MOCK_ADMIN_DASHBOARD } from '../../mock-data/admin/dashboard.mock';
import { MOCK_CONSIGNMENTS } from '../../mock-data/admin/consignments.mock';
import { MOCK_INVENTORY } from '../../mock-data/admin/inventory.mock';

@Injectable({
  providedIn: 'root'
})
export class MockDataService implements DataService {
  private currentUser: User = { ...MOCK_MERCHANT_USER };
  private products: Product[] = [...MOCK_PRODUCTS];
  private cart: Cart = JSON.parse(JSON.stringify(MOCK_CART));
  private cartSubject = new BehaviorSubject<Cart>(JSON.parse(JSON.stringify(MOCK_CART)));
  readonly cart$ = this.cartSubject.asObservable();
  private orders: Order[] = JSON.parse(JSON.stringify(MOCK_ORDERS));
  private khata: KhataAccount = JSON.parse(JSON.stringify(MOCK_KHATA));
  private consignments: Consignment[] = JSON.parse(JSON.stringify(MOCK_CONSIGNMENTS));
  private inventory: InventoryItem[] = JSON.parse(JSON.stringify(MOCK_INVENTORY));

  // ── AUTH ──────────────────────────────────────────────────────
  sendOtp(mobile: string): Observable<{ success: boolean }> {
    return of({ success: true }).pipe(delay(300));
  }

  verifyOtp(req: LoginRequest): Observable<LoginResponse> {
    const isAdmin = req.mobile.startsWith('99999');
    const user = isAdmin ? { ...MOCK_ADMIN_USER } : { ...MOCK_MERCHANT_USER, mobile: req.mobile };
    this.currentUser = user;
    return of({
      token: 'mock-jwt-token-ks-wholesale',
      refreshToken: 'mock-refresh-token-ks-wholesale',
      user
    }).pipe(delay(400));
  }

  getCurrentUser(): Observable<User> {
    return of(this.currentUser);
  }

  // ── PRODUCTS ──────────────────────────────────────────────────
  getProducts(filters?: ProductFilter): Observable<ProductPage> {
    let list = [...this.products];
    if (filters?.category && filters.category !== 'all' && filters.category !== 'All') {
      list = list.filter(p => p.category.toLowerCase().includes(filters.category!.toLowerCase()));
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(p => p.nameEn.toLowerCase().includes(q) || (p.nameTa && p.nameTa.includes(q)) || p.sku.toLowerCase().includes(q));
    }
    if (filters?.inStockOnly) {
      list = list.filter(p => p.inStock);
    }
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 20;
    return of({
      items: list,
      total: list.length,
      page,
      pageSize,
      categories: ['all', 'rice-grains', 'edible-oils', 'pulses-dals', 'spices', 'beverages', 'household', 'salt-sugar', 'packaged-foods']
    }).pipe(delay(200));
  }

  getProductDetail(id: string): Observable<Product> {
    const prod = this.products.find(p => p.id === id);
    if (!prod) return throwError(() => new Error('Product not found'));
    return of(prod).pipe(delay(150));
  }

  getFeaturedProducts(): Observable<Product[]> {
    return of(this.products.slice(0, 4)).pipe(delay(150));
  }

  // ── CART ──────────────────────────────────────────────────────
  getCart(): Observable<Cart> {
    return of(this.cart).pipe(delay(100));
  }

  addToCart(item: CartItem): Observable<Cart> {
    const idx = this.cart.items.findIndex(i => i.productId === item.productId);
    if (idx >= 0) {
      this.cart.items[idx].qty += item.qty;
      this.cart.items[idx].lineTotal = this.cart.items[idx].qty * this.cart.items[idx].rate;
      this.cart.items[idx].gstAmount = (this.cart.items[idx].lineTotal * this.cart.items[idx].gstSlab) / 100;
    } else {
      this.cart.items.push(item);
    }
    this.recalculateCart();
    return of(this.cart).pipe(delay(150));
  }

  updateCartItem(productId: string, qty: number): Observable<Cart> {
    if (qty <= 0) {
      return this.removeFromCart(productId);
    }
    const idx = this.cart.items.findIndex(i => i.productId === productId);
    if (idx >= 0) {
      this.cart.items[idx].qty = qty;
      this.cart.items[idx].lineTotal = qty * this.cart.items[idx].rate;
      this.cart.items[idx].gstAmount = (this.cart.items[idx].lineTotal * this.cart.items[idx].gstSlab) / 100;
      this.recalculateCart();
    }
    return of(this.cart).pipe(delay(150));
  }

  removeFromCart(productId: string): Observable<Cart> {
    this.cart.items = this.cart.items.filter(i => i.productId !== productId);
    this.recalculateCart();
    return of(this.cart).pipe(delay(150));
  }

  clearCart(): Observable<void> {
    this.cart = {
      items: [],
      itemCount: 0,
      subtotal: 0,
      cgst: 0,
      sgst: 0,
      totalGst: 0,
      deliveryFreight: 0,
      total: 0,
      khataAvailable: this.currentUser.availableCredit || 57150,
      khataUtilizationPct: 0
    };
    this.cartSubject.next(JSON.parse(JSON.stringify(this.cart)));
    return of(void 0);
  }

  private recalculateCart(): void {
    let subtotal = 0;
    let totalGst = 0;
    let count = 0;
    for (const item of this.cart.items) {
      subtotal += item.lineTotal;
      totalGst += item.gstAmount;
      count += item.qty;
    }
    this.cart.itemCount = count;
    this.cart.subtotal = subtotal;
    this.cart.cgst = totalGst / 2;
    this.cart.sgst = totalGst / 2;
    this.cart.totalGst = totalGst;
    this.cart.deliveryFreight = subtotal >= 5000 ? 0 : 250;
    this.cart.total = subtotal + totalGst + this.cart.deliveryFreight;
    this.cartSubject.next(JSON.parse(JSON.stringify(this.cart)));
  }

  // ── CHECKOUT ──────────────────────────────────────────────────
  placeOrder(cartId: string, options: PlaceOrderOptions): Observable<Order> {
    const orderNo = `KS-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNo,
      status: 'confirmed',
      placedAt: new Date().toISOString(),
      expectedDelivery: 'Tomorrow by 04:00 PM',
      items: this.cart.items.map(i => ({
        productId: i.productId,
        sku: i.sku,
        nameEn: i.nameEn,
        nameTa: i.nameTa,
        hsn: i.hsn,
        packUnit: i.packUnit,
        qty: i.qty,
        rate: i.rate,
        gstSlab: i.gstSlab,
        gstAmount: i.gstAmount,
        lineTotal: i.lineTotal
      })),
      subtotal: this.cart.subtotal,
      cgst: this.cart.cgst,
      sgst: this.cart.sgst,
      totalGst: this.cart.totalGst,
      freight: this.cart.deliveryFreight,
      total: this.cart.total,
      paymentMode: options.paymentMode,
      deliveryAddress: {
        id: 'addr-01',
        label: 'Main Store',
        storeName: this.currentUser.storeName || 'Sri Murugan Provisions & Stores',
        doorNo: '142',
        street: 'Kumaran Road',
        city: 'Tiruppur',
        district: 'Tiruppur',
        state: 'Tamil Nadu',
        pincode: '641601',
        gstin: this.currentUser.gstNumber
      },
      hubRoute: 'Coimbatore Hub → Tiruppur Central Route',
      dispatchSlot: options.dispatchSlot,
      tracking: [
        { label: 'Order Confirmed', status: 'completed', timestamp: 'Just now', note: 'Order logged & inventory reserved' },
        { label: 'Packed & Barcoded', status: 'pending' },
        { label: 'Dispatched from Hub', status: 'pending' },
        { label: 'Out for Delivery', status: 'pending' },
        { label: 'Delivered & Signed', status: 'pending' }
      ]
    };
    this.orders.unshift(newOrder);
    this.clearCart();
    return of(newOrder).pipe(delay(400));
  }

  // ── ORDERS ────────────────────────────────────────────────────
  getOrders(filters?: OrderFilter): Observable<OrderPage> {
    let list = [...this.orders];
    if (filters?.status && filters.status !== 'all') {
      if (filters.status === 'active') {
        list = list.filter(o => o.status !== 'delivered' && o.status !== 'cancelled');
      } else if (filters.status === 'delivered') {
        list = list.filter(o => o.status === 'delivered');
      } else {
        list = list.filter(o => o.status === filters.status);
      }
    }
    return of({
      items: list,
      total: list.length,
      page: 1,
      pageSize: 20
    }).pipe(delay(200));
  }

  getOrderDetail(id: string): Observable<Order> {
    const o = this.orders.find(item => item.id === id || item.orderNo === id);
    if (!o) return throwError(() => new Error('Order not found'));
    return of(o).pipe(delay(150));
  }

  reorderFromOrder(orderId: string): Observable<Cart> {
    const o = this.orders.find(item => item.id === orderId);
    if (o) {
      for (const item of o.items) {
        this.addToCart({
          productId: item.productId,
          sku: item.sku,
          nameEn: item.nameEn,
          nameTa: item.nameTa,
          brand: 'Brand',
          imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
          packUnit: item.packUnit,
          qty: item.qty,
          rate: item.rate,
          mrp: Math.round(item.rate * 1.15),
          gstSlab: item.gstSlab,
          gstAmount: item.gstAmount,
          lineTotal: item.lineTotal,
          tierLabel: 'Standard Tier',
          hsn: item.hsn
        });
      }
    }
    return of(this.cart);
  }

  submitIssue(orderId: string, issue: IssueReport): Observable<{ ticketId: string }> {
    return of({ ticketId: `TKT-${Math.floor(10000 + Math.random() * 90000)}` }).pipe(delay(300));
  }

  // ── MY LIST ───────────────────────────────────────────────────
  getMyList(): Observable<MyListItem[]> {
    const items: MyListItem[] = this.products.slice(0, 5).map(p => ({
      product: p,
      qty: p.moq || 1,
      isSelected: true
    }));
    return of(items).pipe(delay(150));
  }

  updateMyListItem(productId: string, qty: number): Observable<MyListItem[]> {
    return this.getMyList();
  }

  getFavourites(): Observable<Product[]> {
    return of(this.products.filter(p => p.isFavourite)).pipe(delay(150));
  }

  toggleFavourite(productId: string): Observable<void> {
    const p = this.products.find(item => item.id === productId);
    if (p) p.isFavourite = !p.isFavourite;
    return of(void 0);
  }

  // ── CREDIT LEDGER ─────────────────────────────────────────────
  getKhataAccount(): Observable<KhataAccount> {
    return of(this.khata).pipe(delay(200));
  }

  clearDues(req: ClearDuesRequest): Observable<{ success: boolean }> {
    this.khata.outstanding = Math.max(0, this.khata.outstanding - req.amount);
    this.khata.availableCredit = Math.min(this.khata.creditLimit, this.khata.availableCredit + req.amount);
    this.khata.transactions.unshift({
      id: `tx-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: 'payment',
      description: `Payment via ${req.paymentMode.toUpperCase()} (${req.reference || 'Ref #ONL-SETTLE'})`,
      amount: req.amount,
      balance: this.khata.outstanding
    });
    return of({ success: true }).pipe(delay(300));
  }

  // ── ACCOUNT ───────────────────────────────────────────────────
  getUserProfile(): Observable<User> {
    return of(this.currentUser).pipe(delay(100));
  }

  updateLanguage(lang: 'en' | 'ta'): Observable<void> {
    this.currentUser.preferredLanguage = lang;
    return of(void 0);
  }

  updateWhatsappAlerts(enabled: boolean): Observable<void> {
    this.currentUser.whatsappAlerts = enabled;
    return of(void 0);
  }

  logout(): Observable<void> {
    return of(void 0);
  }

  // ── ADMIN: DASHBOARD ──────────────────────────────────────────
  getAdminDashboard(): Observable<AdminDashboard> {
    return of(MOCK_ADMIN_DASHBOARD).pipe(delay(200));
  }

  // ── ADMIN: ORDERS ─────────────────────────────────────────────
  getConsignments(filters?: ConsignmentFilter): Observable<ConsignmentPage> {
    let list = [...this.consignments];
    if (filters?.status && filters.status !== 'all') {
      list = list.filter(c => c.status === filters.status);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(c => c.orderNo.toLowerCase().includes(q) || c.retailer.toLowerCase().includes(q));
    }
    return of({
      items: list,
      total: list.length,
      page: 1,
      pageSize: 20
    }).pipe(delay(200));
  }

  getConsignmentDetail(id: string): Observable<Consignment> {
    const c = this.consignments.find(item => item.id === id || item.orderNo === id);
    if (!c) return throwError(() => new Error('Consignment not found'));
    return of(c).pipe(delay(150));
  }

  updateConsignmentStatus(id: string, status: string): Observable<void> {
    const c = this.consignments.find(item => item.id === id);
    if (c) c.status = status as any;
    return of(void 0);
  }

  // ── ADMIN: INVENTORY ──────────────────────────────────────────
  getInventory(filters?: InventoryFilter): Observable<InventoryPage> {
    return of({
      items: this.inventory,
      total: this.inventory.length,
      page: 1,
      pageSize: 20
    }).pipe(delay(200));
  }

  createProduct(product: Partial<InventoryItem>): Observable<InventoryItem> {
    const newItem: InventoryItem = {
      id: `prod-${Date.now()}`,
      sku: product.sku || 'SKU-NEW',
      hsn: product.hsn || '19050000',
      nameEn: product.nameEn || '',
      nameTa: product.nameTa,
      brand: product.brand || '',
      category: product.category || 'Grains & Flours',
      stockQty: product.stockQty || 0,
      stockBay: product.stockBay || 'Bay A-01 / Pallet 01',
      batchNo: product.batchNo || 'B26-1025',
      expiryDate: product.expiryDate || '2027-12-31',
      mrp: product.mrp || 500,
      wholesaleRate: product.wholesaleRate || 440,
      marketPrice: product.marketPrice || Math.round((product.wholesaleRate || 440) * 0.96),
      packUnit: product.packUnit || '25 kg Bag',
      packagingType: product.packagingType || 'bag',
      weightValue: product.weightValue || 25,
      weightUnit: product.weightUnit || 'kg',
      moq: product.moq || 1,
      caseSize: product.caseSize || `${product.weightValue || 25} ${product.weightUnit || 'kg'} Wholesale Pack`,
      margin: product.margin || (product.mrp && product.wholesaleRate ? Math.round(((product.mrp - product.wholesaleRate) / product.mrp) * 1000) / 10 : 12.5),
      imageUrl: product.imageUrl || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
      gstSlab: product.gstSlab || 5,
      reorderPoint: product.reorderPoint || 20,
      status: 'active'
    };
    this.inventory.unshift(newItem);
    return of(newItem).pipe(delay(300));
  }

  updateProduct(id: string, product: Partial<InventoryItem>): Observable<InventoryItem> {
    const idx = this.inventory.findIndex(item => item.id === id);
    if (idx >= 0) {
      this.inventory[idx] = { ...this.inventory[idx], ...product };
      return of(this.inventory[idx]);
    }
    return throwError(() => new Error('Inventory item not found'));
  }

  // ── ADMIN: RETAILERS ──────────────────────────────────────────
  getRetailers(filters?: RetailerFilter): Observable<RetailerPage> {
    const list = [...MOCK_ADMIN_DASHBOARD.topRetailers];
    return of({
      items: list,
      total: list.length,
      page: 1,
      pageSize: 20
    }).pipe(delay(200));
  }

  approveRetailer(id: string): Observable<void> {
    const retailer = MOCK_ADMIN_DASHBOARD.topRetailers.find(r => r.id === id);
    if (retailer) {
      retailer.status = 'active';
      if (MOCK_ADMIN_DASHBOARD.pendingKyc > 0) {
        MOCK_ADMIN_DASHBOARD.pendingKyc--;
      }
    }
    return of(void 0).pipe(delay(200));
  }

  rejectRetailer(id: string, reason: string): Observable<void> {
    const retailer = MOCK_ADMIN_DASHBOARD.topRetailers.find(r => r.id === id);
    if (retailer) {
      retailer.status = 'rejected';
      retailer.adminRemarks = reason;
      if (MOCK_ADMIN_DASHBOARD.pendingKyc > 0) {
        MOCK_ADMIN_DASHBOARD.pendingKyc--;
      }
    }
    return of(void 0).pipe(delay(200));
  }

  followUpRetailer(id: string, question: string): Observable<void> {
    const retailer = MOCK_ADMIN_DASHBOARD.topRetailers.find(r => r.id === id);
    if (retailer) {
      retailer.status = 'follow_up_needed';
      retailer.followUpQuestion = question;
      retailer.adminRemarks = `Follow-up sent: ${question}`;
    }
    return of(void 0).pipe(delay(200));
  }

  updateRetailerCreditLimit(id: string, limit: number): Observable<void> {
    const retailer = MOCK_ADMIN_DASHBOARD.topRetailers.find(r => r.id === id);
    if (retailer) {
      retailer.creditLimit = limit;
    }
    return of(void 0).pipe(delay(200));
  }
}
