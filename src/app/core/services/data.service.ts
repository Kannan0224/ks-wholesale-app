import { Observable } from 'rxjs';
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
import { DeliveryAddress, Order, OrderFilter, OrderPage, OrderStatus } from '../models/order.model';
import { Category, Product, ProductFilter, ProductPage } from '../models/product.model';
import { LoginResponse, SignupRequest, User, UserAddress, UserAddressInput } from '../models/user.model';

export interface PlaceOrderOptions {
  addressId?: string;
  deliveryAddress: DeliveryAddress;
  paymentMode: 'upi' | 'cod' | 'debt';
  dispatchSlot: string;
}

export abstract class DataService {
  // Auth
  abstract sendOtp(
    phone: string,
    options?: { email?: string; purpose?: 'signup' | 'login' | 'reset' }
  ): Observable<{ sent: boolean; expiresIn: number; delivery?: string; maskedEmail?: string }>;
  abstract signup(payload: SignupRequest): Observable<LoginResponse>;
  abstract loginWithOtp(phone: string, otp: string): Observable<LoginResponse>;
  abstract loginWithPassword(identifier: string, password: string): Observable<LoginResponse>;
  abstract resetPassword(phone: string, otp: string, newPassword: string): Observable<LoginResponse>;
  abstract changePassword(currentPassword: string, newPassword: string): Observable<{ updated: boolean }>;
  abstract getCurrentUser(): Observable<User>;
  abstract updateProfile(patch: Partial<Pick<User, 'name' | 'city' | 'language' | 'whatsappAlerts'>>): Observable<User>;

  // Saved Delivery Addresses (JWT protected)
  abstract getAddresses(): Observable<UserAddress[]>;
  abstract createAddress(input: UserAddressInput): Observable<UserAddress>;
  abstract updateAddress(id: string, patch: Partial<UserAddressInput>): Observable<UserAddress>;
  abstract setDefaultAddress(id: string): Observable<UserAddress>;
  abstract deleteAddress(id: string): Observable<void>;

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
  abstract updateCartItem(productId: string, qty: number, variantId?: string): Observable<Cart>;
  abstract removeFromCart(productId: string, variantId?: string): Observable<Cart>;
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
  abstract deleteAdminProduct(id: string): Observable<void>;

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

  // Merchant Self-Service & Admin Scoped Special Offers
  abstract getMerchantProfile(): Observable<MerchantProfileResponse>;
  abstract getAdminUsers(search?: string): Observable<User[]>;
  abstract getSpecialOffers(filter?: OfferFilter): Observable<{ items: SpecialOffer[]; total: number }>;
  abstract upsertSpecialOffer(input: CreateOfferInput): Observable<SpecialOffer>;
  abstract updateSpecialOffer(id: string, patch: UpdateOfferInput): Observable<SpecialOffer>;
  abstract deleteSpecialOffer(id: string): Observable<void>;
}
