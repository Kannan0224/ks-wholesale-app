import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ChartData, ChartOptions } from 'chart.js';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../../../core/auth/auth.service';
import { DataService } from '../../../core/services/data.service';
import {
  AdminOverview,
  AdminProductInput,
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
    SelectModule,
    SelectButtonModule,
    TagModule,
    IndianCurrencyPipe,
    KsAdminChartComponent,
    JivenaMarkComponent,
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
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

  // Live computed preview price in Add/Edit Product Modal
  previewOfferPrice = computed(() => {
    const f = this.productForm();
    const mrp = Math.max(0, Number(f.mrp) || 0);
    const val = Math.max(0, Number(f.discountValue) || 0);
    if (f.discountType === 'percent') {
      const pct = Math.min(95, val);
      return Math.round(mrp * (1 - pct / 100) * 100) / 100;
    }
    if (f.discountType === 'flat') {
      return Math.max(0, Math.round((mrp - val) * 100) / 100);
    }
    return mrp;
  });

  previewDiscountPct = computed(() => {
    const mrp = Math.max(0, Number(this.productForm().mrp) || 0);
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
  merchantForm = signal<CreateMerchantInput>({
    businessName: '',
    ownerName: '',
    phone: '',
    city: '',
    creditLimit: 0,
    openingDebt: 0,
    notes: '',
  });

  selectedMerchantForLedger = signal<MerchantAccount | null>(null);
  merchantLedger = signal<MerchantLedgerEntry[]>([]);
  ledgerForm = signal<RecordLedgerInput>({
    type: 'debt',
    amount: 0,
    note: '',
  });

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
    this.orderForm.update((f) => ({
      ...f,
      buyerType: nextType,
      paymentMode: nextType === 'user' && f.paymentMode === 'debt' ? 'cod' : nextType === 'merchant' ? 'debt' : f.paymentMode,
    }));
  }

  submitAdminOrder(): void {
    const f = this.orderForm();
    if (!f.productId || f.qty <= 0) {
      this.showError('Select a product and quantity >= 1.');
      return;
    }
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

  onProductImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.isUploadingImage.set(true);
    this.dataService.uploadProductImage(file).subscribe({
      next: (res) => {
        this.isUploadingImage.set(false);
        this.productForm.update((f) => ({ ...f, imageUrl: res.imageUrl }));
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
    if (!f.nameEn.trim() || !f.packUnit.trim() || Number(f.mrp) <= 0 || !f.imageUrl.trim()) {
      this.showError('Product name, pack unit, MRP (> 0), and image are required.');
      return;
    }

    const editId = this.editingProductId();
    const obs = editId
      ? this.dataService.updateAdminProduct(editId, f)
      : this.dataService.createAdminProduct(f);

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
    this.merchantForm.set({
      businessName: '',
      ownerName: '',
      phone: '',
      city: '',
      creditLimit: 0,
      openingDebt: 0,
      notes: '',
    });
    this.showAddMerchantModal.set(true);
  }

  saveMerchant(): void {
    const f = this.merchantForm();
    if (!f.businessName.trim() || !f.ownerName.trim() || !f.phone.trim()) {
      this.showError('Business name, owner name, and 10-digit phone are required.');
      return;
    }
    this.dataService.createMerchant(f).subscribe({
      next: (m) => {
        this.showAddMerchantModal.set(false);
        this.showToast(`Added merchant ${m.businessName}`);
        this.loadMerchants();
        this.loadOverview();
      },
      error: (err) => this.showError(err?.error?.error || 'Failed to add merchant'),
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
    this.ledgerForm.set({ type: 'payment', amount: 0, note: '' });
    this.dataService.getMerchantLedger(m.id).subscribe({
      next: (entries) => this.merchantLedger.set(entries),
    });
  }

  submitLedgerEntry(): void {
    const m = this.selectedMerchantForLedger();
    const f = this.ledgerForm();
    if (!m || Number(f.amount) <= 0) {
      this.showError('Enter a valid amount greater than ₹0.');
      return;
    }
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

  // Helpers
  showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastMessage.set(null), 3000);
  }

  showError(msg: string): void {
    this.errorBanner.set(msg);
    setTimeout(() => this.errorBanner.set(null), 4000);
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
    if (!f.productId || Number(f.value) <= 0) {
      this.showError('Select a product and enter a positive price or discount value.');
      return;
    }
    if ((f.scope === 'specific_merchant' || f.scope === 'specific_user') && !f.targetId) {
      this.showError('Select a target merchant or user for this specific offer.');
      return;
    }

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
