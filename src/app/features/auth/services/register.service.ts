import { Injectable, signal } from '@angular/core';

export interface RegistrationDraft {
  // Step 1: Owner Info
  fullName: string;
  mobile: string;
  whatsappConsent: boolean;
  roleInStore: 'Store Owner' | 'Managing Partner' | 'Store Manager';
  languagePreference: 'en' | 'ta';

  // Step 2: Store Details
  storeCategory: 'Kirana & Provision' | 'Supermarket' | 'Bakery & Tea' | 'Other Retail';
  storeName: string;
  doorNo: string;
  street: string;
  city: string;
  district: string;
  pincode: string;
  landmark: string;
  hubRoute?: string;

  // Step 3: Verification
  storefrontPhotoUrl?: string;
  billPdfName?: string;
  termsAccepted: boolean;
  referenceId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class RegisterService {
  private initialDraft: RegistrationDraft = {
    fullName: 'R. Subramanian',
    mobile: '98421 88742',
    whatsappConsent: true,
    roleInStore: 'Store Owner',
    languagePreference: 'en',
    storeCategory: 'Kirana & Provision',
    storeName: 'Sri Meenakshi Amman Maligai & Super Store',
    doorNo: '42/7-B',
    street: 'Main Bazaar Road, Near Perumal Kovil Sannathi',
    city: 'Dindigul',
    district: 'Dindigul',
    pincode: '624001',
    landmark: 'Opposite Murugan Bus Stop, Yellow Awning Board',
    hubRoute: 'Madurai Central Hub (Slot #04)',
    storefrontPhotoUrl: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400&q=80',
    billPdfName: 'dindigul_tneb_commercial_bill.pdf',
    termsAccepted: true,
    referenceId: 'KS-DGL-9824B'
  };

  draft = signal<RegistrationDraft>({ ...this.initialDraft });

  updateDraft(partial: Partial<RegistrationDraft>): void {
    this.draft.update(curr => ({ ...curr, ...partial }));
  }

  resetDraft(): void {
    this.draft.set({ ...this.initialDraft });
  }
}
