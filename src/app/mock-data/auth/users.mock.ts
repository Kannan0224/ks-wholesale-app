import { User } from '../../core/models/user.model';

export const MOCK_MERCHANT_USER: User = {
  id: 'usr-mer-001',
  name: 'Karthik Raja',
  mobile: '9876543210',
  role: 'merchant',
  storeName: 'Sri Murugan Provisions & Stores',
  storeCategory: 'Kirana & Provisions',
  gstin: '33AABCS1429B1Z',
  gstNumber: '33AABCS1429B1Z',
  address: '142, Kumaran Road, Near Old Bus Stand, Tiruppur, Tamil Nadu 641601',
  hub: 'Tiruppur Hub (South)',
  khataLimit: 200000,
  availableCredit: 57150,
  overdueAmount: 0,
  verified: true,
  language: 'en',
  preferredLanguage: 'en',
  whatsappAlerts: true
};

export const MOCK_ADMIN_USER: User = {
  id: 'usr-adm-001',
  name: 'K. Senthil Kumar (Operations Lead)',
  mobile: '9999999999',
  role: 'admin',
  hub: 'Coimbatore Central Distribution Hub',
  verified: true,
  language: 'en',
  preferredLanguage: 'en',
  whatsappAlerts: true
};
