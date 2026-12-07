import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { DataService } from '../../../core/services/data.service';
import {
  AdminOverview,
  AdminProductInput,
  CreateMerchantInput,
  MerchantAccount,
  MerchantLedgerEntry,
  RecordLedgerInput,
} from '../../../core/models/admin.model';
import { MonthlyOrderSummary, Order, OrderStatus } from '../../../core/models/order.model';
import { DiscountType, LabelColor, Product } from '../../../core/models/product.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IndianCurrencyPipe],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
  activeTab = signal<'overview' | 'orders' | 'products' | 'merchants'>('overview');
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

  categories = signal<string[]>([]);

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
  }

  switchTab(tab: 'overview' | 'orders' | 'products' | 'merchants'): void {
    this.activeTab.set(tab);
    if (tab === 'overview') this.loadOverview();
    if (tab === 'orders') this.loadMonthlyOrders();
    if (tab === 'products') this.loadProducts();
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

  goToStorefront(): void {
    this.router.navigate(['/shop']);
  }

  logout(): void {
    this.authService.logout();
  }
}
