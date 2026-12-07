import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginResponse, SignupRequest, User } from '../models/user.model';
import { TokenStore } from './token-store.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private tokenStore = inject(TokenStore);
  private platformId = inject(PLATFORM_ID);

  private readonly userSignal = signal<User | null>(null);

  readonly currentUser = this.userSignal.asReadonly();
  readonly token = this.tokenStore.token.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userSignal() && !!this.tokenStore.token());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
  readonly isCustomer = computed(() => this.userSignal()?.role === 'user');

  private get baseUrl(): string {
    return isPlatformBrowser(this.platformId) ? '/api/v1/auth' : 'http://127.0.0.1:8080/api/v1/auth';
  }

  sendOtp(phone: string): Observable<{ sent: boolean; expiresIn: number; devOtp?: string }> {
    return this.http.post<{ sent: boolean; expiresIn: number; devOtp?: string }>(
      `${this.baseUrl}/send-otp`,
      { phone }
    );
  }

  signup(payload: SignupRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/signup`, payload).pipe(
      tap((res) => this.setSession(res.user, res.token))
    );
  }

  loginWithOtp(phone: string, otp: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, { phone, otp }).pipe(
      tap((res) => this.setSession(res.user, res.token))
    );
  }

  updateProfile(patch: Partial<Pick<User, 'name' | 'city' | 'language' | 'whatsappAlerts'>>): Observable<{ user: User }> {
    return this.http.patch<{ user: User }>(`${this.baseUrl}/me`, patch).pipe(
      tap((res) => this.userSignal.set(res.user))
    );
  }

  setSession(user: User, token: string): void {
    this.userSignal.set(user);
    this.tokenStore.token.set(token);
  }

  logout(): void {
    this.userSignal.set(null);
    this.tokenStore.token.set(null);
    this.router.navigate(['/shop']);
  }
}
