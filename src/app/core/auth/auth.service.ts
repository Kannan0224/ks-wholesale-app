import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginResponse, MerchantSummary, SignupRequest, User, UserAddress } from '../models/user.model';
import { environment } from '../../../environments/environment';
import { TokenStore } from './token-store.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private tokenStore = inject(TokenStore);
  private platformId = inject(PLATFORM_ID);

  private readonly userSignal = signal<User | null>(null);
  private readonly merchantSignal = signal<MerchantSummary | null>(null);

  readonly currentUser = this.userSignal.asReadonly();
  readonly merchantSummary = this.merchantSignal.asReadonly();
  readonly token = this.tokenStore.token.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userSignal() && !!this.tokenStore.token());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
  readonly isMerchant = computed(() => this.userSignal()?.accountType === 'merchant');
  readonly isCustomer = computed(() => this.userSignal()?.role === 'user' && this.userSignal()?.accountType !== 'merchant');

  private get baseUrl(): string {
    const root = isPlatformBrowser(this.platformId) ? environment.apiBaseUrl : environment.serverApiBaseUrl;
    return `${root}/auth`;
  }

  sendOtp(
    phone: string,
    options?: { email?: string; purpose?: 'signup' | 'login' | 'reset' }
  ): Observable<{ sent: boolean; expiresIn: number; delivery?: string; maskedEmail?: string }> {
    return this.http.post<{
      sent: boolean;
      expiresIn: number;
      delivery?: string;
      maskedEmail?: string;
    }>(`${this.baseUrl}/send-otp`, {
      phone,
      ...(options?.email ? { email: options.email } : {}),
      ...(options?.purpose ? { purpose: options.purpose } : {}),
    });
  }

  signup(payload: SignupRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/signup`, payload).pipe(
      tap((res) => this.setSession(res.user, res.token, res.merchant ?? null))
    );
  }

  loginWithOtp(phone: string, otp: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, { phone, otp }).pipe(
      tap((res) => this.setSession(res.user, res.token, res.merchant ?? null))
    );
  }

  loginWithPassword(identifier: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}/login-password`, { identifier, password })
      .pipe(tap((res) => this.setSession(res.user, res.token, res.merchant ?? null)));
  }

  resetPassword(phone: string, otp: string, newPassword: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}/reset-password`, { phone, otp, newPassword })
      .pipe(tap((res) => this.setSession(res.user, res.token, res.merchant ?? null)));
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ updated: boolean }> {
    return this.http
      .patch<{ updated: boolean }>(`${this.baseUrl}/password`, { currentPassword, newPassword })
      .pipe(
        tap(() => {
          const cur = this.userSignal();
          if (cur) {
            this.userSignal.set({ ...cur, hasPassword: true });
          }
        })
      );
  }

  updateProfile(patch: Partial<Pick<User, 'name' | 'city' | 'language' | 'whatsappAlerts'>>): Observable<{ user: User }> {
    return this.http.patch<{ user: User }>(`${this.baseUrl}/me`, patch).pipe(
      tap((res) => this.userSignal.set(res.user))
    );
  }

  setSession(user: User, token: string, merchant: MerchantSummary | null = null): void {
    this.userSignal.set(user);
    this.merchantSignal.set(merchant);
    this.tokenStore.token.set(token);
  }

  setMerchantSummary(merchant: MerchantSummary | null): void {
    this.merchantSignal.set(merchant);
  }

  syncPrimaryAddress(addr: Pick<UserAddress, 'addressLine' | 'city' | 'state' | 'country' | 'pincode'>): void {
    const cur = this.userSignal();
    if (!cur) return;
    this.userSignal.set({
      ...cur,
      address: addr.addressLine,
      city: addr.city,
      state: addr.state ?? cur.state,
      country: addr.country ?? cur.country,
      pincode: addr.pincode,
    });
  }

  logout(): void {
    this.userSignal.set(null);
    this.merchantSignal.set(null);
    this.tokenStore.token.set(null);
    this.router.navigate(['/shop']);
  }
}
