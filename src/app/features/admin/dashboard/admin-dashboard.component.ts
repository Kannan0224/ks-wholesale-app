import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ChartData, ChartOptions } from 'chart.js';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { AuthService } from '../../../core/auth/auth.service';
import { cleanIndianPhone, isValidEmail, isValidIndianPhone } from '../../../core/utils/auth-form.util';
import { clearFieldError, FieldErrorMap, focusAndScrollToField } from '../../../core/utils/form-error.util';
import { DataService } from '../../../core/services/data.service';
import {
  AdminOverview,
  AdminProductInput,
  AdminProductVariantInput,
  CreateMerchantInput,
  CreateOfferInput,
  MerchantAccount,
  MerchantLedgerEntry,
  RecordLedgerInput,
  SpecialOffer,
} from '../../../core/models/admin.model';
import { MonthlyOrderSummary, Order, OrderStatus } from '../../../core/models/order.model';
import { DiscountType, LabelColor, OfferPricingMode, OfferScope, Product } from '../../../core/models/product.model';
import { User } from '../../../core/models/user.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';
import { KsAdminChartComponent } from '../components/ks-admin-chart.component';
import { JivenaMarkComponent } from '../../../shared/components/jivena-mark/jivena-mark.component';

export interface AdminSelectOption<T = string> {
  label: string;
  value: T;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    PasswordModule,
    SelectModule,
    SelectButtonModule,
    TagModule,
    TextareaModule,
    IndianCurrencyPipe,
    KsAdminChartComponent,
    JivenaMarkComponent,
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  activeTab = signal<'overview' | 'orders' | 'products' | 'offers' | 'merchants'>('overview');
  mobileSidebarOpen = signal<boolean>(false);
  productViewMode = signal<'grid' | 'table'>('grid');
  selectedOrderForDetail = signal<Order | null>(null);
  toastMessage = signal<string | null>(null);
  errorBanner = signal<string | null>(null);
  isLoading = signal<boolean>(false);

  // Overview
  overview = signal<AdminOverview | null>(null);

  // Monthly Orders with User vs Merchant filters
  orders = signal<Order[]>([]);
  orderSummary = signal<MonthlyOrderSummary | null>(null);
  orderMonth = signal<string>(new Date().toISOString().slice(0, 7)); // YYYY-MM
  allMonthsMode = signal<boolean>(false);
  orderBuyerType = signal<'all' | 'user' | 'merchant'>('all');
  orderStatusFilter = signal<string>('all');
  orderSearch = signal<string>('');

  // Record Admin Order Modal
  showRecordOrderModal = signal<boolean>(false);
  orderForm = signal<{
    buyerType: 'user' | 'merchant';
    merchantId: string;
    buyerName: string;
    buyerPhone: string;
    city: string;
    paymentMode: 'upi' | 'cod' | 'debt';
    productId: string;
    qty: number;
  }>({
    buyerType: 'merchant',
    merchantId: '',
    buyerName: '',
    buyerPhone: '',
    city: 'Madurai',
    paymentMode: 'debt',
    productId: '',
    qty: 1,
  });

  // Products & Discounts & Labels
  products = signal<Product[]>([]);
  productSearch = signal<string>('');
  productCategoryFilter = signal<string>('All');
  showProductModal = signal<boolean>(false);
  editingProductId = signal<string | null>(null);
  isUploadingImage = signal<boolean>(false);
  productToDelete = signal<Product | null>(null);
  deletingProduct = signal<boolean>(false);

  productVariants = signal<AdminProductVariantInput[]>([
    { packUnit: '', mrp: 0, discountType: 'percent', discountValue: 0, stockQty: 0, isDefault: true },
  ]);

  readonly packSizePresets = ['100g', '200g', '500g', '1kg', '5kg', '10kg', '25kg Bag', '50kg Bag', '1 Ton'];

  readonly variantDiscountOptions: AdminSelectOption<DiscountType>[] = [
    { label: 'None', value: 'none' },
    { label: '% OFF', value: 'percent' },
    { label: '₹ OFF', value: 'flat' },
  ];

  productForm = signal<AdminProductInput>({
    nameEn: '',
    nameTa: '',
    brand: '',
    category: '',
    packUnit: '',
    unitSize: '',
    sku: '',
    mrp: 0,
    discountType: 'none',
    discountValue: 0,
    labelText: '',
    labelColor: 'saffron',
    imageUrl: '',
    stockQty: 0,
    featured: true,
    description: '',
  });

  labelPresets = ['Best Seller', 'Hot Deal', 'Fresh Stock', 'Festival Offer', 'Limited'];
  labelColors: { id: LabelColor; name: string }[] = [
    { id: 'saffron', name: 'Amber' },
    { id: 'emerald', name: 'Emerald' },
    { id: 'crimson', name: 'Red' },
    { id: 'navy', name: 'Navy' },
    { id: 'purple', name: 'Purple' },
  ];

  readonly orderStatusFilterOptions: AdminSelectOption[] = [
    { label: 'All Statuses', value: 'all' },
    { label: 'Placed', value: 'placed' },
    { label: 'Confirmed', value: 'confirmed' },
    { label: 'Packed', value: 'packed' },
    { label: 'Dispatched', value: 'dispatched' },
    { label: 'Delivered', value: 'delivered' },
    { label: 'Cancelled', value: 'cancelled' },
  ];

  readonly orderRowStatusOptions: AdminSelectOption<OrderStatus>[] = [
    { label: 'Placed', value: 'placed' },
    { label: 'Confirmed', value: 'confirmed' },
    { label: 'Packed', value: 'packed' },
    { label: 'Dispatched', value: 'dispatched' },
    { label: 'Delivered', value: 'delivered' },
    { label: 'Cancelled', value: 'cancelled' },
  ];

  readonly discountTypeOptions: AdminSelectOption<DiscountType>[] = [
    { label: 'No Discount', value: 'none' },
    { label: 'Percentage (% OFF)', value: 'percent' },
    { label: 'Flat Amount (₹ OFF)', value: 'flat' },
  ];

  readonly merchantStatusFilterOptions: AdminSelectOption<'all' | 'active' | 'suspended'>[] = [
    { label: 'All Statuses', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Suspended', value: 'suspended' },
  ];

  readonly ledgerEntryTypeOptions: AdminSelectOption<'payment' | 'debt'>[] = [
    { label: '- Record Payment Received', value: 'payment' },
    { label: '+ Add Debt Charge', value: 'debt' },
  ];

  readonly recordOrderBuyerTypeOptions: AdminSelectOption<'merchant' | 'user'>[] = [
    { label: 'Merchant', value: 'merchant' },
    { label: 'Customer User', value: 'user' },
  ];

  readonly offerScopeOptions: AdminSelectOption<OfferScope>[] = [
    { label: 'All Merchants (Global Merchant Offer)', value: 'global_merchant' },
    { label: 'Specific Merchant', value: 'specific_merchant' },
    { label: 'Specific Customer User', value: 'specific_user' },
    { label: 'All Global Users (Storefront Override)', value: 'global_user' },
  ];

  readonly offerPricingModeOptions: AdminSelectOption<OfferPricingMode>[] = [
    { label: 'Fixed Special Price (₹)', value: 'fixed_price' },
    { label: 'Percentage Discount (% OFF MRP)', value: 'percent' },
    { label: 'Flat Discount (₹ OFF MRP)', value: 'flat' },
  ];

  readonly offerActiveOptions: AdminSelectOption<boolean>[] = [
    { label: 'Active (Applied Immediately)', value: true },
    { label: 'Paused', value: false },
  ];

  readonly buyerTypeFilterOptions: AdminSelectOption<'all' | 'user' | 'merchant'>[] = [
    { label: 'All', value: 'all' },
    { label: 'Users', value: 'user' },
    { label: 'Merchants', value: 'merchant' },
  ];

  readonly productViewOptions: AdminSelectOption<'grid' | 'table'>[] = [
    { label: 'Grid', value: 'grid' },
    { label: 'Table', value: 'table' },
  ];

  readonly offerScopeFilterOptions: AdminSelectOption<'all' | OfferScope>[] = [
    { label: 'All', value: 'all' },
    { label: 'All Merchants', value: 'global_merchant' },
    { label: 'Specific Merchant', value: 'specific_merchant' },
    { label: 'Specific User', value: 'specific_user' },
    { label: 'Global Users', value: 'global_user' },
  ];

  categories = signal<string[]>([]);

  productCategoryFilterOptions = computed<AdminSelectOption[]>(() => [
    { label: 'All Categories', value: 'All' },
    ...this.categories().map((c) => ({ label: c, value: c })),
  ]);

  productCategoryOptions = computed<AdminSelectOption[]>(() =>
    this.categories().map((c) => ({ label: c, value: c }))
  );

  merchantSimpleOptions = computed<AdminSelectOption[]>(() =>
    this.merchants().map((m) => ({ label: m.businessName, value: m.id }))
  );

  merchantPickerOptions = computed<AdminSelectOption[]>(() =>
    this.merchants().map((m) => ({
      label: `${m.businessName} (${m.phone} • ${m.city})`,
      value: m.id,
    }))
  );

  offerMerchantFilterOptions = computed<AdminSelectOption[]>(() => [
    { label: 'All Merchants', value: '' },
    ...this.merchants().map((m) => ({ label: m.businessName, value: m.id })),
  ]);

  adminUserPickerOptions = computed<AdminSelectOption[]>(() =>
    this.adminUsers().map((u) => ({
      label: `${u.name} (${u.phone} • ${u.accountType})`,
      value: u.id,
    }))
  );

  orderProductPickerOptions = computed<AdminSelectOption[]>(() =>
    this.products().map((p) => ({
      label: `${p.nameEn} (₹${p.sellingPrice.toLocaleString('en-IN')})`,
      value: p.id,
    }))
  );

  offerProductPickerOptions = computed<AdminSelectOption[]>(() =>
    this.products().map((p) => ({
      label: `${p.nameEn} — MRP ₹${p.mrp.toLocaleString('en-IN')} (Base ₹${p.sellingPrice.toLocaleString('en-IN')})`,
      value: p.id,
    }))
  );

  recordOrderPaymentOptions = computed<AdminSelectOption<'debt' | 'upi' | 'cod'>[]>(() =>
    this.orderForm().buyerType === 'merchant'
      ? [
          { label: 'Add to Merchant Debt', value: 'debt' },
          { label: 'UPI', value: 'upi' },
          { label: 'Cash', value: 'cod' },
        ]
      : [
          { label: 'UPI', value: 'upi' },
          { label: 'Cash', value: 'cod' },
        ]
  );

  merchantOffersCount = computed(
    () => this.offers().filter((o) => o.scope === 'global_merchant' || o.scope === 'specific_merchant').length
  );

  // Live computed preview price in Add/Edit Product Modal (tracks default package variant)
  defaultPreviewVariant = computed(() => {
    const vars = this.productVariants();
    return vars.find((v) => v.isDefault) || vars[0];
  });

  computeVariantPrice(v: AdminProductVariantInput): number {
    const mrp = Math.max(0, Number(v.mrp) || 0);
    const val = Math.max(0, Number(v.discountValue) || 0);
    if (v.discountType === 'percent') {
      const pct = Math.min(95, val);
      return Math.round(mrp * (1 - pct / 100) * 100) / 100;
    }
    if (v.discountType === 'flat') {
      return Math.max(0, Math.round((mrp - val) * 100) / 100);
    }
    return mrp;
  }

  previewOfferPrice = computed(() => {
    const def = this.defaultPreviewVariant();
    if (def) return this.computeVariantPrice(def);
    const f = this.productForm();
    return Math.max(0, Number(f.mrp) || 0);
  });

  previewDiscountPct = computed(() => {
    const def = this.defaultPreviewVariant();
    const mrp = Math.max(0, Number(def?.mrp ?? this.productForm().mrp) || 0);
    const offer = this.previewOfferPrice();
    if (mrp <= 0 || offer >= mrp) return 0;
    return Math.round(((mrp - offer) / mrp) * 100);
  });

  filteredProducts = computed(() => {
    const q = this.productSearch().trim().toLowerCase();
    const cat = this.productCategoryFilter();
    return this.products().filter((p) => {
      if (cat !== 'All' && p.category !== cat) return false;
      if (q) {
        return (
          p.nameEn.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
        );
      }
      return true;
    });
  });

  // Admin-Only Merchants & Debt Ledger
  merchants = signal<MerchantAccount[]>([]);
  merchantSearch = signal<string>('');
  merchantStatusFilter = signal<'all' | 'active' | 'suspended'>('all');
  showAddMerchantModal = signal<boolean>(false);
  merchantModalStep = signal<1 | 2>(1);
  merchantModalError = signal<string | null>(null);
  merchantFieldErrors = signal<FieldErrorMap>({});
  savingMerchant = signal<boolean>(false);
  merchantConfirmPassword = signal<string>('');
  merchantForm = signal<CreateMerchantInput>({
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    password: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    creditLimit: 0,
    openingDebt: 0,
    notes: '',
  });

  selectedMerchantForLedger = signal<MerchantAccount | null>(null);
  merchantLedger = signal<MerchantLedgerEntry[]>([]);
  ledgerFieldErrors = signal<FieldErrorMap>({});
  ledgerForm = signal<RecordLedgerInput>({
    type: 'debt',
    amount: 0,
    note: '',
  });

  productFieldErrors = signal<FieldErrorMap>({});
  orderModalFieldErrors = signal<FieldErrorMap>({});
  offerFieldErrors = signal<FieldErrorMap>({});

  totalMerchantsDebt = computed(() =>
    this.merchants().reduce((sum, m) => sum + (m.outstandingDebt || 0), 0)
  );

  // Scoped Special Offers (Global User, Global Merchant, Specific Merchant, Specific User)
  offers = signal<SpecialOffer[]>([]);
  offerScopeFilter = signal<'all' | OfferScope>('all');
  offerMerchantFilter = signal<string>('');
  offerSearch = signal<string>('');
  adminUsers = signal<User[]>([]);
  userLookupQuery = signal<string>('');
  showOfferModal = signal<boolean>(false);
  editingOfferId = signal<string | null>(null);
  offerForm = signal<CreateOfferInput>({
    productId: '',
    scope: 'global_merchant',
    targetId: '',
    pricingMode: 'percent',
    value: 10,
    minQty: 1,
    labelText: 'Merchant Rate',
    labelColor: 'emerald',
    active: true,
  });

  selectedOfferProduct = computed(() => {
    const pid = this.offerForm().productId;
    return this.products().find((p) => p.id === pid) || null;
  });

  offerPreviewPrice = computed(() => {
    const prod = this.selectedOfferProduct();
    const f = this.offerForm();
    if (!prod) return 0;
    const mrp = Math.max(0, prod.mrp || 0);
    const val = Math.max(0, Number(f.value) || 0);
    if (f.pricingMode === 'fixed_price') {
      return Math.min(val, mrp);
    }
    if (f.pricingMode === 'percent') {
      const pct = Math.min(95, val);
      return Math.round(mrp * (1 - pct / 100) * 100) / 100;
    }
    if (f.pricingMode === 'flat') {
      return Math.max(0, Math.round((mrp - val) * 100) / 100);
    }
    return prod.sellingPrice;
  });

  offerPreviewDiscountPct = computed(() => {
    const prod = this.selectedOfferProduct();
    const offerPrice = this.offerPreviewPrice();
    if (!prod || prod.mrp <= 0 || offerPrice >= prod.mrp) return 0;
    return Math.round(((prod.mrp - offerPrice) / prod.mrp) * 100);
  });

  filteredOffers = computed(() => {
    const scope = this.offerScopeFilter();
    const merchId = this.offerMerchantFilter();
    const q = this.offerSearch().trim().toLowerCase();
    return this.offers().filter((o) => {
      if (scope !== 'all' && o.scope !== scope) return false;
      if (merchId && o.targetId !== merchId) return false;
      if (q) {
        return (
          (o.productName || '').toLowerCase().includes(q) ||
          (o.targetLabel || '').toLowerCase().includes(q) ||
          (o.labelText || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  });

  private toastTimer?: ReturnType<typeof setTimeout>;
  private errorTimer?: ReturnType<typeof setTimeout>;

  constructor(
    public authService: AuthService,
    private dataService: DataService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.dataService.getCategories().subscribe({
      next: (cats) => this.categories.set(cats.map((c) => c.label)),
    });
    this.loadOverview();
    this.loadProducts();
    this.loadMerchants();
    this.loadMonthlyOrders();
    this.loadOffers();
  }

  switchTab(tab: 'overview' | 'orders' | 'products' | 'offers' | 'merchants'): void {
    this.activeTab.set(tab);
    this.mobileSidebarOpen.set(false);
    if (tab === 'overview') this.loadOverview();
    if (tab === 'orders') this.loadMonthlyOrders();
    if (tab === 'products') this.loadProducts();
    if (tab === 'offers') {
      this.loadOffers();
      this.loadAdminUsers();
    }
    if (tab === 'merchants') this.loadMerchants();
  }

  loadOverview(): void {
    this.dataService.getAdminOverview().subscribe({
      next: (data) => this.overview.set(data),
    });
  }

  loadMonthlyOrders(): void {
    this.isLoading.set(true);
    this.dataService
      .getAdminOrders({
        month: this.allMonthsMode() ? 'all' : this.orderMonth(),
        buyerType: this.orderBuyerType(),
        status: this.orderStatusFilter(),
        search: this.orderSearch(),
      })
      .subscribe({
        next: (res) => {
          this.orders.set(res.items || []);
          this.orderSummary.set(res.summary || null);
          this.isLoading.set(false);
        },
        error: () => this.isLoading.set(false),
      });
  }

  onBuyerTypeChange(type: 'all' | 'user' | 'merchant'): void {
    this.orderBuyerType.set(type);
    this.loadMonthlyOrders();
  }

  toggleAllMonths(): void {
    this.allMonthsMode.update((v) => !v);
    this.loadMonthlyOrders();
  }

  updateOrderStatus(order: Order, nextStatus: OrderStatus): void {
    this.dataService.updateOrderStatus(order.id, nextStatus).subscribe({
      next: () => {
        this.showToast(`Order ${order.orderNo} updated to ${nextStatus}`);
        this.loadMonthlyOrders();
        this.loadOverview();
      },
      error: (err) => this.showError(err?.error?.error || 'Could not update status'),
    });
  }

  openRecordOrderModal(): void {
    const firstProd = this.products()[0]?.id || '';
    const firstMerch = this.merchants()[0]?.id || '';
    this.orderModalFieldErrors.set({});
    this.orderForm.set({
      buyerType: 'merchant',
      merchantId: firstMerch,
      buyerName: '',
      buyerPhone: '',
      city: 'Madurai',
      paymentMode: 'debt',
      productId: firstProd,
      qty: 1,
    });
    this.showRecordOrderModal.set(true);
  }

  onRecordOrderBuyerTypeChange(nextType: 'user' | 'merchant'): void {
    clearFieldError(this.orderModalFieldErrors, 'order-merchantId');
    clearFieldError(this.orderModalFieldErrors, 'order-buyerName');
    clearFieldError(this.orderModalFieldErrors, 'order-buyerPhone');
    this.orderForm.update((f) => ({
      ...f,
      buyerType: nextType,
      paymentMode: nextType === 'user' && f.paymentMode === 'debt' ? 'cod' : nextType === 'merchant' ? 'debt' : f.paymentMode,
    }));
  }

  submitAdminOrder(): void {
    const f = this.orderForm();
    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    const addErr = (key: string, msg: string) => {
      errors[key] = msg;
      if (!firstKey) firstKey = key;
    };

    if (f.buyerType === 'merchant') {
      if (!f.merchantId) addErr('order-merchantId', 'Please select a merchant.');
    } else {
      if (!f.buyerName.trim()) addErr('order-buyerName', 'Enter the customer name.');
      if (f.buyerPhone.trim() && !isValidIndianPhone(f.buyerPhone)) {
        addErr('order-buyerPhone', 'Enter a valid 10-digit Indian mobile number.');
      }
    }
    if (!f.productId) addErr('order-productId', 'Select a product.');
    if (Number(f.qty) <= 0) addErr('order-qty', 'Quantity must be at least 1.');

    if (firstKey) {
      this.orderModalFieldErrors.set(errors);
      focusAndScrollToField(firstKey);
      return;
    }
    this.orderModalFieldErrors.set({});

    this.dataService
      .createAdminOrder({
        buyerType: f.buyerType,
        merchantId: f.buyerType === 'merchant' ? f.merchantId : undefined,
        buyerName: f.buyerType === 'user' ? f.buyerName : undefined,
        buyerPhone: f.buyerType === 'user' ? f.buyerPhone : undefined,
        city: f.city,
        paymentMode: f.buyerType === 'merchant' ? f.paymentMode : f.paymentMode === 'debt' ? 'cod' : f.paymentMode,
        items: [{ productId: f.productId, qty: Number(f.qty) }],
      })
      .subscribe({
        next: (ord) => {
          this.showRecordOrderModal.set(false);
          this.showToast(`Order ${ord.orderNo} recorded`);
          this.loadMonthlyOrders();
          this.loadOverview();
          this.loadMerchants();
          this.loadProducts();
        },
        error: (err) => this.showError(err?.error?.error || 'Failed to record order'),
      });
  }

  // --- Products & Discounts & Labels ---

  loadProducts(): void {
    this.dataService.getProducts({ pageSize: 100 }).subscribe({
      next: (res) => this.products.set(res.items || []),
    });
  }

  openAddProductModal(): void {
    this.editingProductId.set(null);
    this.productFieldErrors.set({});
    this.productVariants.set([
      { packUnit: '', mrp: 0, discountType: 'percent', discountValue: 0, stockQty: 0, isDefault: true },
    ]);
    this.productForm.set({
      nameEn: '',
      nameTa: '',
      brand: '',
      category: this.categories()[0] || '',
      packUnit: '',
      unitSize: '',
      sku: '',
      mrp: 0,
      discountType: 'percent',
      discountValue: 0,
      labelText: '',
      labelColor: 'saffron',
      imageUrl: '',
      stockQty: 0,
      featured: true,
      description: '',
    });
    this.showProductModal.set(true);
  }

  openEditProductModal(p: Product): void {
    this.editingProductId.set(p.id);
    this.productFieldErrors.set({});
    if (p.variants && p.variants.length > 0) {
      this.productVariants.set(
        p.variants.map((v) => ({
          id: v.id,
          packUnit: v.packUnit,
          unitSize: v.unitSize || v.packUnit,
          sku: v.sku,
          mrp: v.mrp,
          discountType: v.discountType || 'none',
          discountValue: v.discountValue || 0,
          stockQty: v.stockQty,
          isDefault: v.isDefault,
        }))
      );
    } else {
      this.productVariants.set([
        {
          packUnit: p.packUnit,
          unitSize: p.unitSize || p.packUnit,
          sku: p.sku,
          mrp: p.mrp,
          discountType: p.discountType || 'none',
          discountValue: p.discountValue || 0,
          stockQty: p.stockQty,
          isDefault: true,
        },
      ]);
    }
    this.productForm.set({
      nameEn: p.nameEn,
      nameTa: p.nameTa || '',
      brand: p.brand,
      category: p.category,
      categoryId: p.categoryId,
      packUnit: p.packUnit,
      unitSize: p.unitSize || '',
      sku: p.sku,
      mrp: p.mrp,
      discountType: p.discountType || 'none',
      discountValue: p.discountValue || 0,
      labelText: p.labelText || '',
      labelColor: p.labelColor || 'saffron',
      imageUrl: p.imageUrl,
      stockQty: p.stockQty,
      featured: p.featured,
      description: p.description || '',
    });
    this.showProductModal.set(true);
  }

  addPackVariant(presetSize = ''): void {
    const vars = this.productVariants();
    if (presetSize) {
      const emptyIdx = vars.findIndex((v) => !v.packUnit.trim());
      if (emptyIdx > -1) {
        this.productVariants.update((list) =>
          list.map((v, idx) => (idx === emptyIdx ? { ...v, packUnit: presetSize, unitSize: presetSize } : v))
        );
        return;
      }
      const alreadyExists = vars.some((v) => v.packUnit.trim().toLowerCase() === presetSize.toLowerCase());
      if (alreadyExists) {
        this.showError(`Package size "${presetSize}" is already added.`);
        return;
      }
    }
    this.productVariants.update((list) => [
      ...list,
      {
        packUnit: presetSize,
        unitSize: presetSize,
        mrp: 0,
        discountType: 'percent',
        discountValue: 0,
        stockQty: 0,
        isDefault: list.length === 0,
      },
    ]);
  }

  removePackVariant(index: number): void {
    const list = this.productVariants();
    if (list.length <= 1) return;
    const next = list.filter((_, idx) => idx !== index);
    if (!next.some((v) => v.isDefault)) {
      next[0] = { ...next[0], isDefault: true };
    }
    this.productFieldErrors.set({});
    this.productVariants.set(next);
  }

  setDefaultPackVariant(index: number): void {
    this.productVariants.update((list) =>
      list.map((v, idx) => ({ ...v, isDefault: idx === index }))
    );
  }

  setVariantDiscountType(index: number, discountType: DiscountType): void {
    this.productVariants.update((list) =>
      list.map((v, idx) =>
        idx === index
          ? { ...v, discountType, discountValue: discountType === 'none' ? 0 : v.discountValue }
          : v
      )
    );
  }

  confirmDeleteProduct(p: Product): void {
    this.deletingProduct.set(false);
    this.productToDelete.set(p);
  }

  deleteConfirmedProduct(): void {
    const target = this.productToDelete();
    if (!target || this.deletingProduct()) return;
    this.deletingProduct.set(true);
    this.dataService.deleteAdminProduct(target.id).subscribe({
      next: () => {
        this.deletingProduct.set(false);
        this.productToDelete.set(null);
        this.showToast(`Deleted ${target.nameEn}`);
        this.loadProducts();
        this.loadOverview();
        this.loadOffers();
      },
      error: (err) => {
        this.deletingProduct.set(false);
        this.showError(err?.error?.error || 'Failed to delete product');
      },
    });
  }

  onProductImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.isUploadingImage.set(true);
    this.dataService.uploadProductImage(file).subscribe({
      next: (res) => {
        this.isUploadingImage.set(false);
        this.productForm.update((f) => ({ ...f, imageUrl: res.imageUrl }));
        clearFieldError(this.productFieldErrors, 'prod-imageUrl');
        this.showToast('Image uploaded');
      },
      error: (err) => {
        this.isUploadingImage.set(false);
        this.showError(err?.error?.error || 'Image upload failed (max 5MB JPG/PNG/WebP)');
      },
    });
  }

  saveProduct(): void {
    const f = this.productForm();
    const rawVariants = this.productVariants();
    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    const addErr = (key: string, msg: string) => {
      errors[key] = msg;
      if (!firstKey) firstKey = key;
    };

    if (!f.nameEn.trim()) {
      addErr('prod-nameEn', 'Product name is required.');
    }
    if (!f.category.trim()) {
      addErr('prod-category', 'Select a product category.');
    }

    if (rawVariants.length === 0) {
      this.showError('Add at least one package size option.');
      return;
    }

    const seenSizes = new Set<string>();
    const cleanedVariants: AdminProductVariantInput[] = [];
    for (let i = 0; i < rawVariants.length; i++) {
      const v = rawVariants[i];
      const packUnit = (v.packUnit || '').trim();
      const mrp = Number(v.mrp) || 0;
      const discountValue = Math.max(0, Number(v.discountValue) || 0);
      const stockQty = Math.max(0, Math.floor(Number(v.stockQty) || 0));

      if (!packUnit) {
        addErr(`prod-variant-${i}-packUnit`, `Package size #${i + 1} is required (e.g. 100g, 1 Ton).`);
      } else {
        const key = packUnit.toLowerCase();
        if (seenSizes.has(key)) {
          addErr(`prod-variant-${i}-packUnit`, `Duplicate size "${packUnit}". Each option must be unique.`);
        }
        seenSizes.add(key);
      }

      if (mrp <= 0) {
        addErr(`prod-variant-${i}-mrp`, 'Enter an MRP greater than ₹0.');
      }

      if (!firstKey && packUnit) {
        cleanedVariants.push({
          ...(v.id ? { id: v.id } : {}),
          ...(v.sku ? { sku: v.sku } : {}),
          packUnit,
          unitSize: packUnit,
          mrp,
          discountType: v.discountType || 'none',
          discountValue: (v.discountType || 'none') === 'none' ? 0 : discountValue,
          stockQty,
          isDefault: !!v.isDefault,
        });
      }
    }

    if (!f.imageUrl.trim()) {
      addErr('prod-imageUrl', 'Upload a product image or paste an image URL.');
    }

    if (firstKey) {
      this.productFieldErrors.set(errors);
      focusAndScrollToField(firstKey);
      return;
    }
    this.productFieldErrors.set({});

    if (!cleanedVariants.some((v) => v.isDefault)) {
      cleanedVariants[0].isDefault = true;
    }
    const def = cleanedVariants.find((v) => v.isDefault) || cleanedVariants[0];
    const totalStock = cleanedVariants.reduce((sum, v) => sum + v.stockQty, 0);

    const payload: AdminProductInput = {
      ...f,
      nameEn: f.nameEn.trim(),
      brand: (f.brand || '').trim(),
      packUnit: def.packUnit,
      unitSize: def.packUnit,
      mrp: def.mrp,
      discountType: def.discountType,
      discountValue: def.discountValue,
      stockQty: totalStock,
      variants: cleanedVariants,
    };

    const editId = this.editingProductId();
    const obs = editId
      ? this.dataService.updateAdminProduct(editId, payload)
      : this.dataService.createAdminProduct(payload);

    obs.subscribe({
      next: (saved) => {
        this.showProductModal.set(false);
        this.showToast(editId ? `Updated ${saved.nameEn}` : `Added ${saved.nameEn} to Storefront`);
        this.loadProducts();
        this.loadOverview();
      },
      error: (err) => this.showError(err?.error?.error || 'Failed to save product'),
    });
  }

  // --- Admin-Only Merchants with Debt ---

  loadMerchants(): void {
    this.dataService
      .getMerchants({
        search: this.merchantSearch(),
        status: this.merchantStatusFilter(),
      })
      .subscribe({
        next: (res) => this.merchants.set(res.items || []),
      });
  }

  openAddMerchantModal(): void {
    this.merchantModalStep.set(1);
    this.merchantModalError.set(null);
    this.merchantFieldErrors.set({});
    this.savingMerchant.set(false);
    this.merchantConfirmPassword.set('');
    this.merchantForm.set({
      businessName: '',
      ownerName: '',
      phone: '',
      email: '',
      password: '',
      address: '',
      city: '',
      state: '',
      country: 'India',
      pincode: '',
      creditLimit: 0,
      openingDebt: 0,
      notes: '',
    });
    this.showAddMerchantModal.set(true);
  }

  closeAddMerchantModal(): void {
    if (this.savingMerchant()) return;
    this.showAddMerchantModal.set(false);
    this.merchantModalError.set(null);
    this.merchantFieldErrors.set({});
  }

  clearModalFieldError(
    group: 'merchant' | 'product' | 'order' | 'offer' | 'ledger',
    key: string
  ): void {
    const map = {
      merchant: this.merchantFieldErrors,
      product: this.productFieldErrors,
      order: this.orderModalFieldErrors,
      offer: this.offerFieldErrors,
      ledger: this.ledgerFieldErrors,
    }[group];
    clearFieldError(map, key);
    if (group === 'merchant' && this.merchantModalError()) {
      this.merchantModalError.set(null);
    }
  }

  private validateMerchantStep1Fields(): { errors: FieldErrorMap; firstKey: string | null } {
    const f = this.merchantForm();
    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    const addErr = (key: string, msg: string) => {
      errors[key] = msg;
      if (!firstKey) firstKey = key;
    };

    if (f.businessName.trim().length < 2) {
      addErr('merch-businessName', 'Business / store name is required (at least 2 characters).');
    }
    if (f.ownerName.trim().length < 2) {
      addErr('merch-ownerName', 'Owner name is required (at least 2 characters).');
    }
    if (!isValidIndianPhone(f.phone)) {
      addErr('merch-phone', 'Enter a valid 10-digit Indian mobile number.');
    }
    if (Number(f.creditLimit) < 0) {
      addErr('merch-creditLimit', 'Credit limit cannot be negative.');
    }
    if (Number(f.openingDebt) < 0) {
      addErr('merch-openingDebt', 'Opening debt cannot be negative.');
    }
    return { errors, firstKey };
  }

  private validateMerchantStep2Fields(): { errors: FieldErrorMap; firstKey: string | null } {
    const f = this.merchantForm();
    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    const addErr = (key: string, msg: string) => {
      errors[key] = msg;
      if (!firstKey) firstKey = key;
    };

    if (!isValidEmail(f.email || '')) {
      addErr('merch-email', 'Enter a valid Gmail / email address for merchant login & OTP.');
    }
    const pw = f.password || '';
    if (pw.trim().length === 0) {
      addErr('merch-password', 'Create an initial password (minimum 8 characters).');
    } else if (pw.length < 8) {
      addErr('merch-password', 'Password must be at least 8 characters.');
    } else if (pw.length > 72) {
      addErr('merch-password', 'Password must be 72 characters or fewer.');
    }
    if (this.merchantConfirmPassword() !== pw) {
      addErr('merch-confirmPassword', 'Passwords do not match.');
    }
    if ((f.address || '').trim().length < 5) {
      addErr('merch-address', 'Enter the store delivery street / door no. and landmark.');
    }
    const country = (f.country || 'India').trim();
    const pin = (f.pincode || '').trim();
    const isIndia = country.toLowerCase() === 'india';
    if (isIndia ? !/^\d{6}$/.test(pin) : !/^[A-Za-z0-9 -]{4,10}$/.test(pin)) {
      addErr('merch-pincode', isIndia ? 'Enter a valid 6-digit pincode.' : 'Enter a valid postal code.');
    }
    if ((f.city || '').trim().length < 2) {
      addErr('merch-city', 'Enter the merchant city or town.');
    }
    if ((f.state || '').trim().length < 2) {
      addErr('merch-state', 'Enter the merchant state.');
    }
    if (country.length < 2) {
      addErr('merch-country', 'Enter the merchant country.');
    }
    return { errors, firstKey };
  }

  goToMerchantStep(step: 1 | 2): void {
    if (this.savingMerchant()) return;
    if (step === 1) {
      this.merchantModalError.set(null);
      this.merchantModalStep.set(1);
      return;
    }
    const step1 = this.validateMerchantStep1Fields();
    if (step1.firstKey) {
      this.merchantFieldErrors.update((prev) => ({ ...prev, ...step1.errors }));
      focusAndScrollToField(step1.firstKey);
      return;
    }
    this.merchantForm.update((prev) => ({
      ...prev,
      phone: cleanIndianPhone(prev.phone),
    }));
    this.merchantModalError.set(null);
    this.merchantFieldErrors.set({});
    this.merchantModalStep.set(2);
  }

  saveMerchant(): void {
    if (this.savingMerchant()) return;

    const step1 = this.validateMerchantStep1Fields();
    if (step1.firstKey) {
      this.merchantModalStep.set(1);
      this.merchantFieldErrors.update((prev) => ({ ...prev, ...step1.errors }));
      focusAndScrollToField(step1.firstKey);
      return;
    }
    const step2 = this.validateMerchantStep2Fields();
    if (step2.firstKey) {
      this.merchantModalStep.set(2);
      this.merchantFieldErrors.update((prev) => ({ ...prev, ...step2.errors }));
      focusAndScrollToField(step2.firstKey);
      return;
    }

    const f = this.merchantForm();
    const payload: CreateMerchantInput = {
      businessName: f.businessName.trim(),
      ownerName: f.ownerName.trim(),
      phone: cleanIndianPhone(f.phone),
      email: (f.email || '').trim().toLowerCase(),
      password: f.password || '',
      address: (f.address || '').trim(),
      city: f.city.trim(),
      state: (f.state || '').trim(),
      country: (f.country || 'India').trim() || 'India',
      pincode: (f.pincode || '').trim(),
      creditLimit: Number(f.creditLimit) || 0,
      openingDebt: Number(f.openingDebt) || 0,
      notes: (f.notes || '').trim(),
    };

    this.merchantModalError.set(null);
    this.merchantFieldErrors.set({});
    this.savingMerchant.set(true);
    this.dataService.createMerchant(payload).subscribe({
      next: (m) => {
        this.savingMerchant.set(false);
        this.showAddMerchantModal.set(false);
        this.showToast(`Added merchant ${m.businessName} with login account`);
        this.loadMerchants();
        this.loadOverview();
      },
      error: (err) => {
        this.savingMerchant.set(false);
        const msg = err?.error?.error || 'Failed to add merchant';
        const lower = msg.toLowerCase();
        if (lower.includes('mobile') || lower.includes('phone')) {
          this.merchantModalStep.set(1);
          this.merchantFieldErrors.update((prev) => ({ ...prev, 'merch-phone': msg }));
          focusAndScrollToField('merch-phone');
          return;
        }
        if (lower.includes('email')) {
          this.merchantModalStep.set(2);
          this.merchantFieldErrors.update((prev) => ({ ...prev, 'merch-email': msg }));
          focusAndScrollToField('merch-email');
          return;
        }
        if (lower.includes('password')) {
          this.merchantModalStep.set(2);
          this.merchantFieldErrors.update((prev) => ({ ...prev, 'merch-password': msg }));
          focusAndScrollToField('merch-password');
          return;
        }
        if (lower.includes('pincode') || lower.includes('postal')) {
          this.merchantModalStep.set(2);
          this.merchantFieldErrors.update((prev) => ({ ...prev, 'merch-pincode': msg }));
          focusAndScrollToField('merch-pincode');
          return;
        }
        if (lower.includes('city')) {
          this.merchantModalStep.set(2);
          this.merchantFieldErrors.update((prev) => ({ ...prev, 'merch-city': msg }));
          focusAndScrollToField('merch-city');
          return;
        }
        this.merchantModalError.set(msg);
      },
    });
  }

  toggleMerchantStatus(m: MerchantAccount): void {
    const nextStatus = m.status === 'active' ? 'suspended' : 'active';
    this.dataService.updateMerchant(m.id, { status: nextStatus }).subscribe({
      next: () => {
        this.showToast(`${m.businessName} marked ${nextStatus}`);
        this.loadMerchants();
      },
    });
  }

  openLedgerModal(m: MerchantAccount): void {
    this.selectedMerchantForLedger.set(m);
    this.ledgerFieldErrors.set({});
    this.ledgerForm.set({ type: 'payment', amount: 0, note: '' });
    this.dataService.getMerchantLedger(m.id).subscribe({
      next: (entries) => this.merchantLedger.set(entries),
    });
  }

  submitLedgerEntry(): void {
    const m = this.selectedMerchantForLedger();
    const f = this.ledgerForm();
    if (!m || Number(f.amount) <= 0) {
      this.ledgerFieldErrors.set({ 'ledger-amount': 'Enter an amount greater than ₹0.' });
      focusAndScrollToField('ledger-amount');
      return;
    }
    this.ledgerFieldErrors.set({});
    this.dataService.recordMerchantLedger(m.id, f).subscribe({
      next: (res) => {
        this.selectedMerchantForLedger.set(res.merchant);
        this.ledgerForm.set({ type: 'payment', amount: 0, note: '' });
        this.showToast(
          f.type === 'debt'
            ? `Added ₹${f.amount} debt to ${res.merchant.businessName}`
            : `Recorded ₹${f.amount} payment from ${res.merchant.businessName}`
        );
        this.dataService.getMerchantLedger(m.id).subscribe((entries) => this.merchantLedger.set(entries));
        this.loadMerchants();
        this.loadOverview();
      },
      error: (err) => this.showError(err?.error?.error || 'Failed to update merchant debt'),
    });
  }

  ngOnDestroy(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    if (this.errorTimer) clearTimeout(this.errorTimer);
  }

  // Helpers
  showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastMessage.set(null), 3500);
  }

  dismissToast(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage.set(null);
  }

  showError(msg: string): void {
    this.errorBanner.set(msg);
    if (this.errorTimer) clearTimeout(this.errorTimer);
    this.errorTimer = setTimeout(() => this.errorBanner.set(null), 5000);
  }

  dismissError(): void {
    if (this.errorTimer) clearTimeout(this.errorTimer);
    this.errorBanner.set(null);
  }

  setDiscountType(dt: DiscountType): void {
    this.productForm.update((f) => ({ ...f, discountType: dt }));
  }

  setLabelColor(c: LabelColor): void {
    this.productForm.update((f) => ({ ...f, labelColor: c }));
  }

  // --- Scoped Special Offers ---

  loadOffers(): void {
    this.dataService.getSpecialOffers().subscribe({
      next: (res) => this.offers.set(res.items || []),
    });
  }

  loadAdminUsers(): void {
    this.dataService.getAdminUsers(this.userLookupQuery()).subscribe({
      next: (users) => this.adminUsers.set(users),
    });
  }

  openCreateOfferModal(presetProductId?: string, presetScope?: OfferScope, presetTargetId?: string): void {
    this.editingOfferId.set(null);
    this.offerFieldErrors.set({});
    const defaultPid = presetProductId || this.products()[0]?.id || '';
    const scope = presetScope || 'global_merchant';
    if (this.adminUsers().length === 0) {
      this.loadAdminUsers();
    }
    this.offerForm.set({
      productId: defaultPid,
      scope,
      targetId: presetTargetId || (scope === 'specific_merchant' ? this.merchants()[0]?.id || '' : ''),
      pricingMode: 'percent',
      value: 15,
      minQty: 1,
      labelText: scope === 'global_user' ? 'Special Offer' : 'Merchant Rate',
      labelColor: scope === 'specific_merchant' ? 'emerald' : 'navy',
      active: true,
    });
    this.showOfferModal.set(true);
  }

  openEditOfferModal(offer: SpecialOffer): void {
    this.editingOfferId.set(offer.id);
    this.offerFieldErrors.set({});
    if (this.adminUsers().length === 0) {
      this.loadAdminUsers();
    }
    this.offerForm.set({
      productId: offer.productId,
      scope: offer.scope,
      targetId: offer.targetId || '',
      pricingMode: offer.pricingMode,
      value: offer.value,
      minQty: offer.minQty || 1,
      labelText: offer.labelText || '',
      labelColor: offer.labelColor || 'emerald',
      active: offer.active,
    });
    this.showOfferModal.set(true);
  }

  openOffersForMerchant(m: MerchantAccount): void {
    this.offerScopeFilter.set('specific_merchant');
    this.offerMerchantFilter.set(m.id);
    this.switchTab('offers');
  }

  onOfferScopeChange(scope: OfferScope): void {
    clearFieldError(this.offerFieldErrors, 'offer-targetId');
    let nextTarget = '';
    if (scope === 'specific_merchant') {
      nextTarget = this.merchants()[0]?.id || '';
    } else if (scope === 'specific_user') {
      if (this.adminUsers().length === 0) this.loadAdminUsers();
      nextTarget = this.adminUsers()[0]?.id || '';
    }
    this.offerForm.update((f) => ({ ...f, scope, targetId: nextTarget }));
  }

  setOfferPricingMode(mode: OfferPricingMode): void {
    const prod = this.selectedOfferProduct();
    const defaultVal = mode === 'fixed_price' ? Math.round((prod?.sellingPrice || prod?.mrp || 100) * 0.9) : 10;
    this.offerForm.update((f) => ({ ...f, pricingMode: mode, value: defaultVal }));
  }

  setOfferLabelColor(c: LabelColor): void {
    this.offerForm.update((f) => ({ ...f, labelColor: c }));
  }

  saveOffer(): void {
    const f = this.offerForm();
    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    const addErr = (key: string, msg: string) => {
      errors[key] = msg;
      if (!firstKey) firstKey = key;
    };

    if ((f.scope === 'specific_merchant' || f.scope === 'specific_user') && !f.targetId) {
      addErr(
        'offer-targetId',
        f.scope === 'specific_merchant' ? 'Select a target merchant.' : 'Select a target customer user.'
      );
    }
    if (!f.productId) {
      addErr('offer-productId', 'Select a product for this offer.');
    }
    const val = Number(f.value);
    if (!f.value || val <= 0) {
      addErr('offer-value', 'Enter a positive price or discount value.');
    } else if (f.pricingMode === 'percent' && val > 95) {
      addErr('offer-value', 'Discount percentage must be 95% or less.');
    }
    if (Number(f.minQty) < 1) {
      addErr('offer-minQty', 'Minimum qty must be at least 1.');
    }

    if (firstKey) {
      this.offerFieldErrors.set(errors);
      focusAndScrollToField(firstKey);
      return;
    }
    this.offerFieldErrors.set({});

    const editId = this.editingOfferId();
    const req$ = editId
      ? this.dataService.updateSpecialOffer(editId, {
          pricingMode: f.pricingMode,
          value: Number(f.value),
          minQty: Number(f.minQty) || 1,
          labelText: f.labelText,
          labelColor: f.labelColor,
          active: f.active,
        })
      : this.dataService.upsertSpecialOffer({
          ...f,
          value: Number(f.value),
          minQty: Number(f.minQty) || 1,
        });

    req$.subscribe({
      next: () => {
        this.showOfferModal.set(false);
        this.showToast(editId ? 'Special offer updated' : 'Special offer saved');
        this.loadOffers();
      },
      error: (err) => this.showError(err?.error?.error || 'Failed to save special offer'),
    });
  }

  toggleOfferActive(offer: SpecialOffer): void {
    this.dataService.updateSpecialOffer(offer.id, { active: !offer.active }).subscribe({
      next: () => {
        this.showToast(`Offer ${!offer.active ? 'activated' : 'paused'}`);
        this.loadOffers();
      },
      error: (err) => this.showError(err?.error?.error || 'Could not update offer'),
    });
  }

  deleteOffer(offer: SpecialOffer): void {
    this.dataService.deleteSpecialOffer(offer.id).subscribe({
      next: () => {
        this.showToast('Special offer deleted');
        this.loadOffers();
      },
      error: (err) => this.showError(err?.error?.error || 'Failed to delete offer'),
    });
  }

  formatOfferScope(scope: OfferScope): string {
    switch (scope) {
      case 'global_merchant':
        return 'All Merchants';
      case 'specific_merchant':
        return 'Specific Merchant';
      case 'specific_user':
        return 'Specific User';
      default:
        return 'Global Users';
    }
  }

  computeEffectivePrice(offer: SpecialOffer): number {
    const prod = this.products().find((p) => p.id === offer.productId);
    if (!prod) return offer.value;
    if (offer.pricingMode === 'fixed_price') return Math.min(offer.value, prod.mrp);
    if (offer.pricingMode === 'percent') return Math.round(prod.mrp * (1 - Math.min(95, offer.value) / 100) * 100) / 100;
    return Math.max(0, Math.round((prod.mrp - offer.value) * 100) / 100);
  }

  goToStorefront(): void {
    this.router.navigate(['/shop']);
  }

  formatMonthLabel(ym: string): string {
    if (!ym || !ym.includes('-')) return ym || 'This Month';
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  openOrdersForType(type: 'all' | 'user' | 'merchant'): void {
    this.orderBuyerType.set(type);
    this.switchTab('orders');
  }

  // --- Summary & Chart.js Datasets ---

  activeOffersCount = computed(() => this.offers().filter((o) => o.active).length);
  inStockProductsCount = computed(() => this.products().filter((p) => p.stockQty > 0).length);
  lowStockProductsCount = computed(() => this.products().filter((p) => p.stockQty <= 20).length);
  avgProductDiscount = computed(() => {
    const list = this.products();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, p) => acc + (p.discountPercent || 0), 0);
    return Math.round(sum / list.length);
  });

  activeTabMeta = computed(() => {
    switch (this.activeTab()) {
      case 'orders':
        return {
          title: 'Monthly Orders',
          subtitle: 'Filter customer vs merchant orders, inspect items, and update fulfillment status',
        };
      case 'products':
        return {
          title: 'Products & Catalog',
          subtitle: 'Manage inventory, MRP, standard discounts, and product badges',
        };
      case 'offers':
        return {
          title: 'Special Offers',
          subtitle: 'Set custom prices or discounts for all merchants, specific merchants, or global users',
        };
      case 'merchants':
        return {
          title: 'Merchants & Debt Ledger',
          subtitle: 'Manage wholesale merchant logins, credit limits, and Khata balances',
        };
      default:
        return {
          title: 'Business Overview',
          subtitle: 'Live revenue trends, customer vs merchant splits, stock health, and recent orders',
        };
    }
  });

  // 1. Overview Revenue Trend (Bar chart grouped by date)
  revenueTrendChartData = computed<ChartData<'bar'>>(() => {
    const src = this.overview()?.recentOrders || this.orders();
    const byDate = new Map<string, { label: string; user: number; merchant: number }>();

    const sorted = [...src].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const o of sorted) {
      const d = new Date(o.createdAt);
      const key = isNaN(d.getTime()) ? 'Recent' : d.toISOString().slice(0, 10);
      const label = isNaN(d.getTime())
        ? 'Recent'
        : d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      const bucket = byDate.get(key) || { label, user: 0, merchant: 0 };
      if (o.buyerType === 'merchant') {
        bucket.merchant += o.total || 0;
      } else {
        bucket.user += o.total || 0;
      }
      byDate.set(key, bucket);
    }

    const entries = Array.from(byDate.values());
    return {
      labels: entries.map((e) => e.label),
      datasets: [
        {
          label: 'Customer Revenue (₹)',
          data: entries.map((e) => Math.round(e.user)),
          backgroundColor: '#1a6df4',
          borderRadius: 6,
          maxBarThickness: 32,
        },
        {
          label: 'Merchant Revenue (₹)',
          data: entries.map((e) => Math.round(e.merchant)),
          backgroundColor: '#10b981',
          borderRadius: 6,
          maxBarThickness: 32,
        },
      ],
    };
  });

  // 2. Overview Buyer Revenue Split (Doughnut)
  buyerSplitChartData = computed<ChartData<'doughnut'>>(() => {
    const ov = this.overview();
    const userRev = Math.round(ov?.userRevenue || 0);
    const merchRev = Math.round(ov?.merchantRevenue || 0);
    return {
      labels: ['Customer Orders', 'Merchant Orders'],
      datasets: [
        {
          data: userRev === 0 && merchRev === 0 ? [1, 0] : [userRev, merchRev],
          backgroundColor: ['#1a6df4', '#10b981'],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    };
  });

  // 3. Products & Overview Stock by Category (Horizontal Bar)
  categoryStockChartData = computed<ChartData<'bar'>>(() => {
    const byCat = new Map<string, number>();
    for (const p of this.products()) {
      const cat = p.category || 'Other';
      byCat.set(cat, (byCat.get(cat) || 0) + (p.stockQty || 0));
    }
    const labels = Array.from(byCat.keys());
    const values = Array.from(byCat.values());
    return {
      labels,
      datasets: [
        {
          label: 'Units in Stock',
          data: values,
          backgroundColor: ['#1a6df4', '#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#8b5cf6'],
          borderRadius: 6,
          maxBarThickness: 22,
        },
      ],
    };
  });

  // 4. Monthly Orders Payment Mix (Doughnut)
  monthlyPaymentChartData = computed<ChartData<'doughnut'>>(() => {
    let cod = 0;
    let upi = 0;
    let debt = 0;
    for (const o of this.orders()) {
      if (o.paymentMode === 'debt') debt += o.total || 0;
      else if (o.paymentMode === 'upi') upi += o.total || 0;
      else cod += o.total || 0;
    }
    return {
      labels: ['Cash on Delivery', 'UPI', 'Merchant Credit (Debt)'],
      datasets: [
        {
          data: cod + upi + debt === 0 ? [1, 0, 0] : [Math.round(cod), Math.round(upi), Math.round(debt)],
          backgroundColor: ['#1a6df4', '#10b981', '#f59e0b'],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    };
  });

  // 5. Merchants Credit Utilization vs Debt (Stacked Horizontal Bar)
  merchantCreditChartData = computed<ChartData<'bar'>>(() => {
    const top = this.merchants().slice(0, 8);
    return {
      labels: top.map((m) => m.businessName),
      datasets: [
        {
          label: 'Outstanding Debt (₹)',
          data: top.map((m) => Math.round(m.outstandingDebt || 0)),
          backgroundColor: '#ef4444',
          borderRadius: 4,
          maxBarThickness: 20,
        },
        {
          label: 'Available Credit (₹)',
          data: top.map((m) => Math.max(0, Math.round((m.creditLimit || 0) - (m.outstandingDebt || 0)))),
          backgroundColor: '#10b981',
          borderRadius: 4,
          maxBarThickness: 20,
        },
      ],
    };
  });

  readonly barChartOptions: ChartOptions<'bar'> = {
    plugins: {
      legend: { position: 'top', align: 'end' },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 11, weight: 700 } } },
      y: {
        beginAtZero: true,
        grid: { color: '#f1f5f9' },
        ticks: {
          color: '#64748b',
          font: { size: 11 },
          callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`,
        },
      },
    },
  };

  readonly doughnutChartOptions: ChartOptions<'doughnut'> = {
    cutout: '66%',
    plugins: {
      legend: { position: 'bottom' },
    },
  };

  readonly horizontalStockOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: {
      x: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { color: '#64748b', font: { size: 11 } } },
      y: { grid: { display: false }, ticks: { color: '#1e293b', font: { size: 11, weight: 700 } } },
    },
  };

  readonly stackedCreditOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    plugins: { legend: { position: 'top', align: 'end' } },
    scales: {
      x: {
        stacked: true,
        beginAtZero: true,
        grid: { color: '#f1f5f9' },
        ticks: {
          color: '#64748b',
          font: { size: 11 },
          callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`,
        },
      },
      y: {
        stacked: true,
        grid: { display: false },
        ticks: { color: '#1e293b', font: { size: 11, weight: 700 } },
      },
    },
  };

  formatOrderItemsSummary(o: Order): string {
    if (!o.items || o.items.length === 0) {
      return `${o.itemCount} ${o.itemCount === 1 ? 'item' : 'items'}`;
    }
    const first = o.items[0].nameEn;
    if (o.items.length === 1) {
      return `${first} × ${o.items[0].qty}`;
    }
    return `${first} + ${o.items.length - 1} more`;
  }

  merchantCreditPct(m: MerchantAccount): number {
    if (!m.creditLimit || m.creditLimit <= 0) return 0;
    return Math.min(100, Math.round(((m.outstandingDebt || 0) / m.creditLimit) * 100));
  }

  orderStatusSeverity(status: string): 'info' | 'warn' | 'success' | 'danger' | 'secondary' {
    switch (status) {
      case 'delivered':
        return 'success';
      case 'cancelled':
        return 'danger';
      case 'packed':
      case 'dispatched':
        return 'warn';
      case 'placed':
      case 'confirmed':
        return 'info';
      default:
        return 'secondary';
    }
  }

  onOfferScopeFilterChange(nextScope: 'all' | OfferScope): void {
    this.offerScopeFilter.set(nextScope);
    if (nextScope !== 'specific_merchant') {
      this.offerMerchantFilter.set('');
    }
  }

  openOrderDetail(o: Order): void {
    this.selectedOrderForDetail.set(o);
  }

  logout(): void {
    this.authService.logout();
  }
}
