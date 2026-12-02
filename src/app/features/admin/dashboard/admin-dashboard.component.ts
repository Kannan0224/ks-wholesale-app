import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/services/data.service';
import { AuthService } from '../../../core/auth/auth.service';
import {
  AdminDashboard, Consignment, InventoryItem, RetailerAccount
} from '../../../core/models/admin.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IndianCurrencyPipe],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit {
  activeTab = signal<'overview' | 'consignments' | 'inventory' | 'retailers' | 'analytics'>('overview');
  isLoading = signal<boolean>(true);
  toastMessage = signal<string | null>(null);
  private toastTimer?: any;

  // Raw data signals
  dashboard = signal<AdminDashboard | null>(null);
  consignments = signal<Consignment[]>([]);
  inventory = signal<InventoryItem[]>([]);
  retailers = signal<RetailerAccount[]>([]);

  // Consignment Filters
  consignmentsSearch = signal<string>('');
  consignmentsStatus = signal<string>('all');

  // Inventory Filters
  inventorySearch = signal<string>('');
  inventoryCategory = signal<string>('all');

  // Retailer Filters
  retailerFilter = signal<'all' | 'pending' | 'overdue' | 'follow_up'>('all');

  // Modals
  showAddSkuModal = signal<boolean>(false);
  selectedConsignment = signal<Consignment | null>(null);
  editingRetailer = signal<RetailerAccount | null>(null);
  newCreditLimit = signal<number>(200000);

  // KYC Verification Drawer/Modal
  selectedRetailerKyc = signal<RetailerAccount | null>(null);
  kycDecisionMode = signal<'approve' | 'reject' | 'follow_up'>('approve');
  kycCustomCredit = signal<number>(150000);
  kycRemarks = signal<string>('');
  kycQuestion = signal<string>('');
  selectedDocPreview = signal<string | null>(null);

  // Preset SVG vector for instant zero-failure wholesale packaging preview
  defaultFallbackImg = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 240' width='100%' height='100%'><defs><linearGradient id='bg' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='%231e293b'/><stop offset='100%' stop-color='%230f172a'/></linearGradient><linearGradient id='gold' x1='0%' y1='0%' x2='100%' y2='0%'><stop offset='0%' stop-color='%23f59e0b'/><stop offset='100%' stop-color='%23d97706'/></linearGradient></defs><rect width='400' height='240' fill='url(%23bg)'/><circle cx='200' cy='95' r='46' fill='%23334155' stroke='%23475569' stroke-width='2'/><g fill='none' stroke='%23f59e0b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round' transform='translate(180, 75)'><path d='M20 5 L36 15 L20 25 L4 15 Z'/><path d='M4 15 L4 35 L20 45 L20 25'/><path d='M36 15 L36 35 L20 45'/></g><rect x='120' y='155' width='160' height='26' rx='13' fill='url(%23gold)'/><text x='200' y='172' font-family='system-ui, -apple-system, sans-serif' font-size='11' font-weight='700' fill='%23ffffff' text-anchor='middle' letter-spacing='0.5'>VERIFIED WHOLESALE LOT</text><text x='200' y='200' font-family='system-ui, -apple-system, sans-serif' font-size='12' font-weight='600' fill='%2394a3b8' text-anchor='middle'>KS Godown Grade-A Certified</text></svg>";

  imagePresets = [
    { label: 'Atta / Wheat', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80' },
    { label: 'Sunflower Oil', url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80' },
    { label: 'Toor Dal', url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80' },
    { label: 'Ponni Rice', url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80' },
    { label: 'Tea Dust', url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&q=80' },
    { label: 'Detergent Box', url: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=400&q=80' },
    { label: 'Chilli / Spices', url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80' },
    { label: 'Iodized Salt', url: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&q=80' }
  ];

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img) {
      img.onerror = null;
      img.src = this.defaultFallbackImg;
    }
  }

  setPresetCredit(amount: number): void {
    this.newCreditLimit.set(amount);
  }

  // Comprehensive New SKU Form State
  newSku = signal<Partial<InventoryItem>>({
    sku: 'UDH-TOOR-50KG',
    hsn: '07136000',
    nameEn: 'Udhaiyam Premium Bold Toor Dal',
    nameTa: 'உதயம் முதல் தர துவரம் பருப்பு',
    brand: 'Udhaiyam',
    category: 'Pulses & Dals',
    packagingType: 'bag',
    weightValue: 50,
    weightUnit: 'kg',
    packUnit: '50 kg Jute Bag',
    moq: 1,
    caseSize: '1 x 50 kg Wholesale Bag',
    marketPrice: 6850,
    wholesaleRate: 7100,
    mrp: 7800,
    margin: 8.9,
    imageUrl: '',
    gstSlab: 0,
    stockBay: 'Bay A-03 / Pallet 05',
    stockQty: 40,
    reorderPoint: 15,
    batchNo: 'U26-1028',
    expiryDate: '2027-11-30'
  });

  // Filtered Consignments
  filteredConsignments = computed(() => {
    let list = this.consignments();
    const status = this.consignmentsStatus();
    const query = this.consignmentsSearch().toLowerCase().trim();

    if (status !== 'all') {
      list = list.filter(c => c.status === status);
    }
    if (query) {
      list = list.filter(c =>
        c.orderNo.toLowerCase().includes(query) ||
        c.retailer.toLowerCase().includes(query) ||
        c.route.toLowerCase().includes(query) ||
        (c.vehicle && c.vehicle.toLowerCase().includes(query))
      );
    }
    return list;
  });

  // Filtered Inventory
  filteredInventory = computed(() => {
    let list = this.inventory();
    const cat = this.inventoryCategory();
    const query = this.inventorySearch().toLowerCase().trim();

    if (cat !== 'all') {
      list = list.filter(i => i.category === cat);
    }
    if (query) {
      list = list.filter(i =>
        i.nameEn.toLowerCase().includes(query) ||
        i.sku.toLowerCase().includes(query) ||
        i.brand.toLowerCase().includes(query) ||
        i.stockBay.toLowerCase().includes(query) ||
        (i.packUnit && i.packUnit.toLowerCase().includes(query))
      );
    }
    return list;
  });

  // Filtered Retailers
  filteredRetailers = computed(() => {
    let list = this.retailers();
    const f = this.retailerFilter();
    if (f === 'pending') {
      return list.filter(r => r.status === 'pending');
    }
    if (f === 'overdue') {
      return list.filter(r => r.khataStatus === 'overdue');
    }
    if (f === 'follow_up') {
      return list.filter(r => r.status === 'follow_up_needed');
    }
    return list;
  });

  // Badges & Counters
  pendingConsignmentsCount = computed(() =>
    this.consignments().filter(c => c.status === 'pending').length
  );
  pendingKycCount = computed(() =>
    this.retailers().filter(r => r.status === 'pending').length
  );
  followUpKycCount = computed(() =>
    this.retailers().filter(r => r.status === 'follow_up_needed').length
  );
  lowStockCount = computed(() =>
    this.inventory().filter(i => i.stockQty <= i.reorderPoint).length
  );

  constructor(
    private dataService: DataService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData(): void {
    this.isLoading.set(true);

    this.dataService.getAdminDashboard().subscribe(d => {
      this.dashboard.set(d);
    });

    this.dataService.getConsignments().subscribe(res => {
      this.consignments.set(res.items);
    });

    this.dataService.getInventory().subscribe(res => {
      this.inventory.set(res.items);
    });

    this.dataService.getRetailers().subscribe(res => {
      this.retailers.set(res.items);
      this.isLoading.set(false);
    });
  }

  // ── Consignment Actions ──
  advanceConsignmentStatus(c: Consignment): void {
    let nextStatus: Consignment['status'] = 'weighing';
    if (c.status === 'pending') nextStatus = 'packed';
    else if (c.status === 'packed') nextStatus = 'weighing';
    else if (c.status === 'weighing') nextStatus = 'dispatched';
    else if (c.status === 'dispatched') nextStatus = 'delivered';

    this.dataService.updateConsignmentStatus(c.id, nextStatus).subscribe(() => {
      this.consignments.update(items =>
        items.map(item => item.id === c.id ? { ...item, status: nextStatus } : item)
      );
      this.showToast(`Consignment ${c.orderNo} updated to ${nextStatus.toUpperCase()}`);
    });
  }

  openConsignmentDetail(c: Consignment): void {
    this.selectedConsignment.set(c);
  }

  closeConsignmentDetail(): void {
    this.selectedConsignment.set(null);
  }

  getConsignmentStep(status: string): number {
    switch (status) {
      case 'pending': return 1;
      case 'packed': return 2;
      case 'weighing': return 3;
      case 'dispatched': return 4;
      case 'delivered': return 5;
      default: return 1;
    }
  }

  getNextStepActionName(status: string): string {
    switch (status) {
      case 'pending': return 'Mark Packed & Ready';
      case 'packed': return 'Weigh Consignment & Gen E-Way';
      case 'weighing': return 'Dispatch to Hub Fleet';
      case 'dispatched': return 'Confirm Store Delivery';
      default: return 'Completed';
    }
  }

  copyEwayBill(ewayBillNo?: string): void {
    if (!ewayBillNo || ewayBillNo.includes('Pending')) {
      this.showToast('E-Way Bill is still pending generation');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(ewayBillNo).then(() => {
        this.showToast(`E-Way Bill #${ewayBillNo} copied to clipboard`);
      }).catch(() => {
        this.showToast(`E-Way Bill: ${ewayBillNo}`);
      });
    } else {
      this.showToast(`E-Way Bill: ${ewayBillNo}`);
    }
  }

  // ── Inventory & Stock Control ──
  restockItem(item: InventoryItem, qty: number): void {
    const updatedQty = item.stockQty + qty;
    this.dataService.updateProduct(item.id, { stockQty: updatedQty }).subscribe(() => {
      this.inventory.update(items =>
        items.map(i => i.id === item.id ? { ...i, stockQty: updatedQty } : i)
      );
      this.showToast(`Restocked +${qty} units of ${item.nameEn}`);
    });
  }

  openAddSkuModal(): void {
    this.showAddSkuModal.set(true);
  }

  closeAddSkuModal(): void {
    this.showAddSkuModal.set(false);
  }

  // Reactive calculation helpers for Add SKU
  onPackagingChange(): void {
    const s = this.newSku();
    const typeLabel = s.packagingType === 'bag' ? 'Bag'
      : s.packagingType === 'tin' ? 'Tin'
      : s.packagingType === 'box' ? 'Box'
      : s.packagingType === 'pouch' ? 'Pouch'
      : s.packagingType === 'can' ? 'Can' : 'Pack';

    const packUnit = `${s.weightValue || 1} ${s.weightUnit || 'kg'} ${typeLabel}`;
    const caseSize = `1 x ${packUnit}`;
    this.newSku.update(v => ({ ...v, packUnit, caseSize }));
  }

  onPricingChange(): void {
    const s = this.newSku();
    const mrp = Number(s.mrp) || 0;
    const wholesale = Number(s.wholesaleRate) || 0;
    if (mrp > 0 && wholesale > 0) {
      const margin = Math.round(((mrp - wholesale) / mrp) * 1000) / 10;
      this.newSku.update(v => ({ ...v, margin }));
    }
  }

  selectImagePreset(url: string): void {
    this.newSku.update(v => ({ ...v, imageUrl: url }));
  }

  submitNewSku(): void {
    const s = this.newSku();
    if (!s.nameEn || !s.sku) {
      alert('Please fill in Product Name and SKU Code');
      return;
    }

    this.dataService.createProduct(s).subscribe(created => {
      this.inventory.update(items => [created, ...items]);
      this.closeAddSkuModal();
      this.showToast(`New SKU ${created.nameEn} (${created.packUnit}) added to godown catalog!`);
    });
  }

  // ── Retailer Accounts & KYC Verification ──
  openKycReviewModal(r: RetailerAccount): void {
    this.selectedRetailerKyc.set(r);
    this.kycDecisionMode.set(r.status === 'pending' ? 'approve' : 'follow_up');
    this.kycCustomCredit.set(r.requestedCreditLimit || r.creditLimit || 150000);
    this.kycRemarks.set('');
    this.kycQuestion.set(r.followUpQuestion || '');
    this.selectedDocPreview.set(null);
  }

  setKycCreditPreset(amount: number): void {
    this.kycCustomCredit.set(amount);
  }

  adjustKycCredit(delta: number): void {
    const current = this.kycCustomCredit();
    const next = Math.max(25000, current + delta);
    this.kycCustomCredit.set(next);
  }

  setFollowUpTemplate(msg: string): void {
    this.kycQuestion.set(msg);
  }

  setRejectTemplate(msg: string): void {
    this.kycRemarks.set(msg);
  }

  inspectDoc(docType: string): void {
    this.selectedDocPreview.set(docType);
  }

  closeDocLightbox(): void {
    this.selectedDocPreview.set(null);
  }

  closeKycReviewModal(): void {
    this.selectedRetailerKyc.set(null);
    this.selectedDocPreview.set(null);
  }

  confirmApproveKyc(): void {
    const r = this.selectedRetailerKyc();
    if (!r) return;
    const approvedLimit = this.kycCustomCredit();

    this.dataService.approveRetailer(r.id).subscribe(() => {
      this.dataService.updateRetailerCreditLimit(r.id, approvedLimit).subscribe(() => {
        this.retailers.update(items =>
          items.map(item => item.id === r.id ? { ...item, status: 'active', creditLimit: approvedLimit } : item)
        );
        this.closeKycReviewModal();
        this.showToast(`KYC Approved: ${r.storeName} is now active with ₹${approvedLimit.toLocaleString('en-IN')} Khata limit!`);
      });
    });
  }

  confirmRejectKyc(): void {
    const r = this.selectedRetailerKyc();
    if (!r) return;
    const reason = this.kycRemarks().trim();
    if (!reason) {
      alert('Please provide a reason or remarks for rejection/cancellation.');
      return;
    }

    this.dataService.rejectRetailer(r.id, reason).subscribe(() => {
      this.retailers.update(items =>
        items.map(item => item.id === r.id ? { ...item, status: 'rejected', adminRemarks: reason } : item)
      );
      this.closeKycReviewModal();
      this.showToast(`Application for ${r.storeName} rejected with recorded remarks.`);
    });
  }

  confirmFollowUpKyc(): void {
    const r = this.selectedRetailerKyc();
    if (!r) return;
    const question = this.kycQuestion().trim();
    if (!question) {
      alert('Please enter your follow-up question or required clarification.');
      return;
    }

    this.dataService.followUpRetailer(r.id, question).subscribe(() => {
      this.retailers.update(items =>
        items.map(item => item.id === r.id ? {
          ...item,
          status: 'follow_up_needed',
          followUpQuestion: question,
          adminRemarks: `Follow-up sent: ${question}`
        } : item)
      );
      this.closeKycReviewModal();
      this.showToast(`Follow-up inquiry dispatched to ${r.ownerName} (${r.mobile || r.storeName})`);
    });
  }

  openEditCreditModal(r: RetailerAccount): void {
    this.editingRetailer.set(r);
    this.newCreditLimit.set(r.creditLimit);
  }

  closeEditCreditModal(): void {
    this.editingRetailer.set(null);
  }

  saveCreditLimit(): void {
    const r = this.editingRetailer();
    if (!r) return;
    const limit = this.newCreditLimit();
    this.dataService.updateRetailerCreditLimit(r.id, limit).subscribe(() => {
      this.retailers.update(items =>
        items.map(item => item.id === r.id ? { ...item, creditLimit: limit } : item)
      );
      this.closeEditCreditModal();
      this.showToast(`Khata credit limit updated for ${r.storeName}`);
    });
  }

  // ── Toast Helper ──
  showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set(null);
    }, 2800);
  }

  logout(): void {
    this.authService.logout();
  }
}
