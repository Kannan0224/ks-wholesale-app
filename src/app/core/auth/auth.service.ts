import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { User, LoginResponse } from '../models/user.model';
import { DataService } from '../services/data.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private userSignal = signal<User | null>(null);
  private tokenSignal = signal<string | null>(null);

  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userSignal());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
  readonly isMerchant = computed(() => this.userSignal()?.role === 'merchant');

  constructor(
    private dataService: DataService,
    private router: Router
  ) {
    // Check localStorage in browser environment
    if (typeof window !== 'undefined') {
      const savedUser = localStorage.getItem('ks_user');
      const savedToken = localStorage.getItem('ks_token');
      if (savedUser && savedToken) {
        try {
          this.userSignal.set(JSON.parse(savedUser));
          this.tokenSignal.set(savedToken);
        } catch {
          this.clearSession();
        }
      }
    }
  }

  sendOtp(mobile: string): Observable<{ success: boolean }> {
    return this.dataService.sendOtp(mobile);
  }

  loginWithOtp(mobile: string, otp: string): Observable<LoginResponse> {
    return this.dataService.verifyOtp({ mobile, otp }).pipe(
      tap(res => {
        this.userSignal.set(res.user);
        this.tokenSignal.set(res.token);
        if (typeof window !== 'undefined') {
          localStorage.setItem('ks_user', JSON.stringify(res.user));
          localStorage.setItem('ks_token', res.token);
        }
      })
    );
  }

  setUser(user: User): void {
    this.userSignal.set(user);
    if (typeof window !== 'undefined') {
      localStorage.setItem('ks_user', JSON.stringify(user));
    }
  }

  logout(): void {
    this.clearSession();
    this.router.navigate(['/auth/login']);
  }

  private clearSession(): void {
    this.userSignal.set(null);
    this.tokenSignal.set(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ks_user');
      localStorage.removeItem('ks_token');
    }
  }
}
