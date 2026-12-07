export type UserRole = 'user' | 'admin';
export type AccountType = 'user' | 'merchant';

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  accountType: AccountType;
  city?: string;
  language: 'en' | 'ta';
  whatsappAlerts: boolean;
  createdAt?: string;
}

export interface SignupRequest {
  name: string;
  phone: string;
  email?: string;
  city?: string;
  otp: string;
}

export interface LoginRequest {
  phone: string;
  otp: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}
