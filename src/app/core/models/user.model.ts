export type UserRole = 'user' | 'admin';
export type AccountType = 'user' | 'merchant';

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  emailVerified?: boolean;
  hasPassword?: boolean;
  role: UserRole;
  accountType: AccountType;
  merchantId?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  language: 'en' | 'ta';
  whatsappAlerts: boolean;
  createdAt?: string;
}

export interface MerchantSummary {
  id: string;
  businessName: string;
  ownerName: string;
  creditLimit: number;
  outstandingDebt: number;
  availableCredit: number;
  status: 'active' | 'suspended';
}

export interface SignupRequest {
  name: string;
  phone: string;
  email: string;
  password: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  otp: string;
}

export interface LoginRequest {
  phone: string;
  otp: string;
}

export interface LoginResponse {
  user: User;
  token?: string;
  merchant?: MerchantSummary;
}

export interface SessionResponse {
  authenticated: boolean;
  user: User | null;
  merchant?: MerchantSummary;
}

export interface UserAddress {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  state?: string;
  country?: string;
  pincode: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserAddressInput {
  label?: string;
  recipientName?: string;
  phone?: string;
  addressLine: string;
  city: string;
  state?: string;
  country?: string;
  pincode: string;
  isDefault?: boolean;
}
