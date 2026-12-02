// src/app/core/models/user.model.ts
export type UserRole = 'merchant' | 'admin';

export interface User {
  id: string;
  mobile: string;
  name: string;
  role: UserRole;
  storeId?: string;
  storeName?: string;
  storeCategory?: string;
  gstin?: string;
  gstNumber?: string;
  address?: string;
  hub?: string;
  verified: boolean;
  khataLimit?: number;
  availableCredit?: number;
  overdueAmount?: number;
  language?: 'en' | 'ta';
  preferredLanguage?: 'en' | 'ta';
  whatsappAlerts?: boolean;
}

export interface LoginRequest {
  mobile: string;
  otp: string;
}

export interface LoginResponse {
  user: User;
  token: string;
  refreshToken: string;
}
