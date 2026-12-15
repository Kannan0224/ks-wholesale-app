import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { AuthService } from '../../../core/auth/auth.service';
import { DataService } from '../../../core/services/data.service';
import { isValidIndianPhone } from '../../../core/utils/auth-form.util';
import { clearFieldError, FieldErrorMap, focusAndScrollToField } from '../../../core/utils/form-error.util';
import { MerchantLedgerEntry } from '../../../core/models/admin.model';
import { MerchantSummary, User, UserAddress, UserAddressInput } from '../../../core/models/user.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    CheckboxModule,
    DialogModule,
    InputTextModule,
    PasswordModule,
    SelectButtonModule,
    TagModule,
    TextareaModule,
    ToggleSwitchModule,
    IndianCurrencyPipe,
  ],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss',
})
export class AccountComponent implements OnInit {
  user = signal<User | null>(null);
  merchant = signal<MerchantSummary | null>(null);
  merchantLedger = signal<MerchantLedgerEntry[]>([]);
  savedAddresses = signal<UserAddress[]>([]);
  addressesLoading = signal<boolean>(true);
  addressDialogOpen = signal<boolean>(false);
  editingAddressId = signal<string | null>(null);
  savingAddress = signal<boolean>(false);
  addressError = signal<string | null>(null);
  addressFieldErrors = signal<FieldErrorMap>({});
  passwordFieldErrors = signal<FieldErrorMap>({});

  addressForm: UserAddressInput = {
    label: 'Home',
    recipientName: '',
    phone: '',
    addressLine: '',
    city: '',
    state: 'Tamil Nadu',
    country: 'India',
    pincode: '',
    isDefault: false,
  };
  readonly labelPresets = ['Home', 'Shop', 'Warehouse', 'Office'];

  isLoading = signal<boolean>(true);
  whatsappAlerts = signal<boolean>(true);
  selectedLang = signal<'en' | 'ta'>('en');
  currentPasswordInput = '';
  newPasswordInput = '';
  confirmPasswordInput = '';
  passwordSaving = signal<boolean>(false);
  passwordError = signal<string | null>(null);
  passwordSuccess = signal<string | null>(null);
  readonly languageOptions: { label: string; value: 'en' | 'ta' }[] = [
    { label: 'English', value: 'en' },
    { label: 'தமிழ்', value: 'ta' },
  ];

  constructor(
    public authService: AuthService,
    private dataService: DataService
  ) {}

  ngOnInit(): void {
    const cur = this.authService.currentUser();
    if (cur) {
      this.user.set(cur);
      this.whatsappAlerts.set(cur.whatsappAlerts ?? true);
      this.selectedLang.set(cur.language || 'en');
      this.isLoading.set(false);
      this.loadAddresses();
      if (cur.accountType === 'merchant') {
        this.loadMerchantProfile();
      }
    } else {
      this.dataService.getCurrentUser().subscribe({
        next: (u) => {
          this.user.set(u);
          this.whatsappAlerts.set(u.whatsappAlerts ?? true);
          this.selectedLang.set(u.language || 'en');
          this.isLoading.set(false);
          this.loadAddresses();
          if (u.accountType === 'merchant') {
            this.loadMerchantProfile();
          }
        },
        error: () => {
          this.isLoading.set(false);
        },
      });
    }
  }

  loadAddresses(): void {
    this.addressesLoading.set(true);
    this.dataService.getAddresses().subscribe({
      next: (items) => {
        this.savedAddresses.set(items);
        this.addressesLoading.set(false);
      },
      error: () => {
        this.addressesLoading.set(false);
      },
    });
  }

  openAddAddress(): void {
    const u = this.user();
    this.editingAddressId.set(null);
    this.addressError.set(null);
    this.addressFieldErrors.set({});
    this.addressForm = {
      label: u?.accountType === 'merchant' ? 'Shop' : 'Home',
      recipientName: u?.name || '',
      phone: u?.phone || '',
      addressLine: '',
      city: u?.city || '',
      state: u?.state || 'Tamil Nadu',
      country: u?.country || 'India',
      pincode: '',
      isDefault: this.savedAddresses().length === 0,
    };
    this.addressDialogOpen.set(true);
  }

  openEditAddress(addr: UserAddress): void {
    this.editingAddressId.set(addr.id);
    this.addressError.set(null);
    this.addressFieldErrors.set({});
    this.addressForm = {
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      addressLine: addr.addressLine,
      city: addr.city,
      state: addr.state || '',
      country: addr.country || 'India',
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    };
    this.addressDialogOpen.set(true);
  }

  clearAddressFieldError(key: string): void {
    clearFieldError(this.addressFieldErrors, key);
    if (this.addressError()) this.addressError.set(null);
  }

  clearPasswordFieldError(key: string): void {
    clearFieldError(this.passwordFieldErrors, key);
    if (this.passwordError()) this.passwordError.set(null);
  }

  saveAddress(): void {
    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    const addErr = (key: string, msg: string) => {
      errors[key] = msg;
      if (!firstKey) firstKey = key;
    };

    const rawPhone = (this.addressForm.phone || '').trim();
    if (rawPhone && !isValidIndianPhone(rawPhone)) {
      addErr('acc-addr-phone', 'Enter a valid 10-digit Indian mobile number.');
    }
    const line = (this.addressForm.addressLine || '').trim();
    if (line.length < 5) {
      addErr('acc-addr-line', 'Enter street / door no. and landmark.');
    }
    const city = (this.addressForm.city || '').trim();
    if (city.length < 2) {
      addErr('acc-addr-city', 'Enter city or town.');
    }
    const country = (this.addressForm.country || 'India').trim();
    const isIndia = country.toLowerCase() === 'india';
    const pin = (this.addressForm.pincode || '').trim();
    if (isIndia ? !/^\d{6}$/.test(pin) : !/^[A-Za-z0-9 -]{4,10}$/.test(pin)) {
      addErr('acc-addr-pincode', isIndia ? 'Enter a valid 6-digit pincode.' : 'Enter a valid postal code.');
    }

    if (firstKey) {
      this.addressFieldErrors.set(errors);
      focusAndScrollToField(firstKey);
      return;
    }

    this.addressFieldErrors.set({});
    this.addressError.set(null);
    this.savingAddress.set(true);

    const payload: UserAddressInput = {
      label: (this.addressForm.label || 'Home').trim(),
      recipientName: (this.addressForm.recipientName || '').trim(),
      phone: rawPhone,
      addressLine: line,
      city,
      state: (this.addressForm.state || '').trim(),
      country: country || 'India',
      pincode: pin,
      isDefault: !!this.addressForm.isDefault,
    };

    const editId = this.editingAddressId();
    const req$ = editId
      ? this.dataService.updateAddress(editId, payload)
      : this.dataService.createAddress(payload);

    req$.subscribe({
      next: () => {
        this.savingAddress.set(false);
        this.addressDialogOpen.set(false);
        this.loadAddresses();
        this.user.set(this.authService.currentUser());
      },
      error: (err) => {
        this.savingAddress.set(false);
        const msg = err?.error?.error || 'Failed to save address.';
        const lower = msg.toLowerCase();
        if (lower.includes('pincode') || lower.includes('postal')) {
          this.addressFieldErrors.set({ 'acc-addr-pincode': msg });
          focusAndScrollToField('acc-addr-pincode');
          return;
        }
        if (lower.includes('phone') || lower.includes('mobile')) {
          this.addressFieldErrors.set({ 'acc-addr-phone': msg });
          focusAndScrollToField('acc-addr-phone');
          return;
        }
        if (lower.includes('city')) {
          this.addressFieldErrors.set({ 'acc-addr-city': msg });
          focusAndScrollToField('acc-addr-city');
          return;
        }
        this.addressError.set(msg);
      },
    });
  }

  makeDefaultAddress(addr: UserAddress): void {
    if (addr.isDefault) return;
    this.dataService.setDefaultAddress(addr.id).subscribe({
      next: () => {
        this.loadAddresses();
        this.user.set(this.authService.currentUser());
      },
    });
  }

  removeAddress(addr: UserAddress): void {
    this.dataService.deleteAddress(addr.id).subscribe({
      next: () => {
        this.loadAddresses();
        if (addr.isDefault) {
          this.dataService.getCurrentUser().subscribe({
            next: (u) => {
              this.authService.syncPrimaryAddress({
                addressLine: u.address || '',
                city: u.city || '',
                state: u.state,
                country: u.country,
                pincode: u.pincode || '',
              });
              this.user.set(u);
            },
          });
        }
      },
    });
  }

  private loadMerchantProfile(): void {
    this.dataService.getMerchantProfile().subscribe({
      next: (res) => {
        this.merchant.set(res.merchant);
        this.merchantLedger.set(res.ledger || []);
      },
      error: () => {},
    });
  }

  toggleWhatsapp(nextVal?: boolean): void {
    const newVal = typeof nextVal === 'boolean' ? nextVal : !this.whatsappAlerts();
    this.whatsappAlerts.set(newVal);
    this.dataService.updateProfile({ whatsappAlerts: newVal }).subscribe();
  }

  setLang(lang: 'en' | 'ta'): void {
    this.selectedLang.set(lang);
    this.dataService.updateProfile({ language: lang }).subscribe();
  }

  savePassword(): void {
    const u = this.user();
    if (!u) return;
    this.passwordError.set(null);
    this.passwordSuccess.set(null);

    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    const addErr = (key: string, msg: string) => {
      errors[key] = msg;
      if (!firstKey) firstKey = key;
    };

    if (u.hasPassword && !this.currentPasswordInput) {
      addErr('acc-pw-current', 'Please enter your current password.');
    }
    if (this.newPasswordInput.length < 8) {
      addErr('acc-pw-new', 'Password must be at least 8 characters.');
    } else if (this.newPasswordInput.length > 72) {
      addErr('acc-pw-new', 'Password must be 72 characters or fewer.');
    }
    if (this.newPasswordInput !== this.confirmPasswordInput) {
      addErr('acc-pw-confirm', 'Passwords do not match.');
    }

    if (firstKey) {
      this.passwordFieldErrors.set(errors);
      focusAndScrollToField(firstKey);
      return;
    }

    this.passwordFieldErrors.set({});
    this.passwordSaving.set(true);
    this.dataService.changePassword(this.currentPasswordInput, this.newPasswordInput).subscribe({
      next: () => {
        this.passwordSaving.set(false);
        this.currentPasswordInput = '';
        this.newPasswordInput = '';
        this.confirmPasswordInput = '';
        this.passwordSuccess.set(u.hasPassword ? 'Password updated successfully.' : 'Password created successfully.');
        this.dataService.getCurrentUser().subscribe({
          next: (updated) => this.user.set(updated),
        });
      },
      error: (err) => {
        this.passwordSaving.set(false);
        const msg = err?.error?.error || 'Failed to update password.';
        const lower = msg.toLowerCase();
        if (lower.includes('current') || lower.includes('incorrect')) {
          this.passwordFieldErrors.set({ 'acc-pw-current': msg });
          focusAndScrollToField('acc-pw-current');
          return;
        }
        if (lower.includes('password')) {
          this.passwordFieldErrors.set({ 'acc-pw-new': msg });
          focusAndScrollToField('acc-pw-new');
          return;
        }
        this.passwordError.set(msg);
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
