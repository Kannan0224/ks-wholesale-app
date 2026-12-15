import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, firstValueFrom, of, shareReplay, tap, throwError } from 'rxjs';
import {
  LoginResponse,
  MerchantSummary,
  SessionResponse,
  SignupRequest,
  User,
  UserAddress,
} from '../models/user.model';
import { environment } from '../../../environments/environment';
import { SKIP_GLOBAL_ERROR_PAGE } from '../services/network-status.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  private readonly userSignal = signal<User | null>(null);
  private readonly merchantSignal = signal<MerchantSummary | null>(null);
  private refreshInFlight$: Observable<LoginResponse> | null = null;

  readonly currentUser = this.userSignal.asReadonly();
  readonly merchantSummary = this.merchantSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userSignal());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
  readonly isMerchant = computed(() => this.userSignal()?.accountType === 'merchant');
  readonly isCustomer = computed(() => this.userSignal()?.role === 'user' && this.userSignal()?.accountType !== 'merchant');

  private get baseUrl(): string {
    const root = isPlatformBrowser(this.platformId) ? environment.apiBaseUrl : environment.serverApiBaseUrl;
    return `${root}/auth`;
  }

  /**
   * Restores an active HttpOnly cookie session (rotating via refresh token if access JWT expired)
   * during app bootstrap before route guards run.
   */
  restoreSession(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.resolve();
    }

    return firstValueFrom(
      this.http
        .post<SessionResponse>(
          `${this.baseUrl}/session`,
          {},
          {
            withCredentials: true,
            context: new HttpContext().set(SKIP_GLOBAL_ERROR_PAGE, true),
          }
        )
        .pipe(
          tap((res) => {
            if (res.authenticated && res.user) {
              this.setSession(res.user, res.merchant ?? null);
            } else {
              this.clearSession();
            }
          }),
          catchError(() => {
            this.clearSession();
            return of({ authenticated: false, user: null } as SessionResponse);
          })
        )
    ).then(() => undefined);
  }

  /**
   * Coalesces concurrent 401 refresh attempts into a single HttpOnly refresh-token rotation request.
   */
  refreshSession(): Observable<LoginResponse> {
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.http
        .post<LoginResponse>(
          `${this.baseUrl}/refresh`,
          {},
          {
            withCredentials: true,
            context: new HttpContext().set(SKIP_GLOBAL_ERROR_PAGE, true),
          }
        )
        .pipe(
          tap((res) => this.setSession(res.user, res.merchant ?? null)),
          catchError((err) => {
            this.clearSession();
            return throwError(() => err);
          }),
          finalize(() => {
            this.refreshInFlight$ = null;
          }),
          shareReplay(1)
        );
    }
    return this.refreshInFlight$;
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
      tap((res) => this.setSession(res.user, res.merchant ?? null))
    );
  }

  loginWithOtp(phone: string, otp: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, { phone, otp }).pipe(
      tap((res) => this.setSession(res.user, res.merchant ?? null))
    );
  }

  loginWithPassword(identifier: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}/login-password`, { identifier, password })
      .pipe(tap((res) => this.setSession(res.user, res.merchant ?? null)));
  }

  resetPassword(phone: string, otp: string, newPassword: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}/reset-password`, { phone, otp, newPassword })
      .pipe(tap((res) => this.setSession(res.user, res.merchant ?? null)));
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

  setSession(user: User, merchant: MerchantSummary | null = null): void {
    this.userSignal.set(user);
    this.merchantSignal.set(merchant);
  }

  clearSession(): void {
    this.userSignal.set(null);
    this.merchantSignal.set(null);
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

  logout(redirectTo = '/shop', queryParams?: Record<string, string>): void {
    this.clearSession();
    this.http
      .post<{ loggedOut: boolean }>(
        `${this.baseUrl}/logout`,
        {},
        {
          withCredentials: true,
          context: new HttpContext().set(SKIP_GLOBAL_ERROR_PAGE, true),
        }
      )
      .pipe(
        catchError(() => of({ loggedOut: true })),
        finalize(() => {
          void this.router.navigate([redirectTo], queryParams ? { queryParams } : undefined);
        })
      )
      .subscribe();
  }
}
