import { Observable } from 'rxjs';
import {
  AdminCreateOrderInput,
  AdminOverview,
  AdminProductInput,
  CreateMerchantInput,
  MerchantAccount,
  MerchantFilter,
  MerchantLedgerEntry,
  RecordLedgerInput,
} from '../models/admin.model';
import { Cart, CartItem } from '../models/cart.model';
import { DeliveryAddress, Order, OrderFilter, OrderPage, OrderStatus } from '../models/order.model';
import { Category, Product, ProductFilter, ProductPage } from '../models/product.model';
import { LoginResponse, SignupRequest, User } from '../models/user.model';

export interface PlaceOrderOptions {
  deliveryAddress: DeliveryAddress;
  paymentMode: 'upi' | 'cod';
  dispatchSlot: string;
}

export abstract class DataService {
  // Auth
  abstract sendOtp(phone: string): Observable<{ sent: boolean; expiresIn: number; devOtp?: string }>;
  abstract signup(payload: SignupRequest): Observable<LoginResponse>;
  abstract loginWithOtp(phone: string, otp: string): Observable<LoginResponse>;
  abstract getCurrentUser(): Observable<User>;
  abstract updateProfile(patch: Partial<Pick<User, 'name' | 'city' | 'language' | 'whatsappAlerts'>>): Observable<User>;

  // Public Catalog
  abstract getCategories(): Observable<Category[]>;
  abstract getProducts(filters?: ProductFilter): Observable<ProductPage>;
  abstract getProductDetail(id: string): Observable<Product>;
  abstract getFeaturedProducts(): Observable<Product[]>;
  abstract toggleFavourite(productId: string): Observable<void>;

  // In-memory Session Cart (Guests & Signed-in Users)
  abstract cart$: Observable<Cart>;
  abstract getCart(): Observable<Cart>;
  abstract addToCart(item: CartItem): Observable<Cart>;
  abstract updateCartItem(productId: string, qty: number): Observable<Cart>;
  abstract removeFromCart(productId: string): Observable<Cart>;
  abstract clearCart(): Observable<Cart>;

  // User Orders (JWT protected)
  abstract placeOrder(options: PlaceOrderOptions): Observable<Order>;
  abstract getOrders(filter?: OrderFilter): Observable<OrderPage>;
  abstract getOrderDetail(id: string): Observable<Order>;
  abstract reorderFromOrder(orderId: string): Observable<Cart>;

  // Admin Overview & Monthly Orders (JWT Admin protected)
  abstract getAdminOverview(): Observable<AdminOverview>;
  abstract getAdminOrders(filter?: OrderFilter): Observable<OrderPage>;
  abstract createAdminOrder(input: AdminCreateOrderInput): Observable<Order>;
  abstract updateOrderStatus(orderId: string, status: OrderStatus): Observable<Order>;

  // Admin Products + Discounts + Image + Label
  abstract uploadProductImage(file: File): Observable<{ imageUrl: string }>;
  abstract createAdminProduct(input: AdminProductInput): Observable<Product>;
  abstract updateAdminProduct(id: string, input: AdminProductInput): Observable<Product>;

  // Admin-Only Merchants & Debt Ledger
  abstract getMerchants(filter?: MerchantFilter): Observable<{ items: MerchantAccount[]; total: number }>;
  abstract createMerchant(input: CreateMerchantInput): Observable<MerchantAccount>;
  abstract updateMerchant(
    id: string,
    patch: Partial<Pick<MerchantAccount, 'creditLimit' | 'status' | 'notes'>>
  ): Observable<MerchantAccount>;
  abstract getMerchantLedger(merchantId: string): Observable<MerchantLedgerEntry[]>;
  abstract recordMerchantLedger(
    merchantId: string,
    entry: RecordLedgerInput
  ): Observable<{ merchant: MerchantAccount; entry: MerchantLedgerEntry }>;
}
