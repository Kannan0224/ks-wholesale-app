import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { KsOtpInputComponent } from '../../../../shared/components/ks-otp-input/ks-otp-input.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, KsOtpInputComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  mode = signal<'login' | 'signup'>('login');

  name = '';
  phone = '';
  city = '';
  email = '';

  otpSent = signal<boolean>(false);
  otpValue = signal<string>('');
  devOtpHint = signal<string | null>(null);
  isLoading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
  returnUrl = '/shop';

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const initialMode = this.route.snapshot.data['mode'];
    if (initialMode === 'signup') {
      this.mode.set('signup');
    }
    this.route.queryParams.subscribe((params) => {
      if (params['returnUrl']) {
        this.returnUrl = params['returnUrl'];
      }
      if (params['mode'] === 'signup') {
        this.mode.set('signup');
      }
    });
  }

  switchMode(next: 'login' | 'signup'): void {
    this.mode.set(next);
    this.otpSent.set(false);
    this.otpValue.set('');
    this.devOtpHint.set(null);
    this.errorMsg.set(null);
  }

  get isValidPhone(): boolean {
    const cleaned = this.phone.replace(/\D/g, '').slice(-10);
    return /^[6-9]\d{9}$/.test(cleaned);
  }

  sendOtp(): void {
    if (!this.isValidPhone) {
      this.errorMsg.set('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (this.mode() === 'signup' && this.name.trim().length < 2) {
      this.errorMsg.set('Please enter your full name to create an account.');
      return;
    }

    this.errorMsg.set(null);
    this.isLoading.set(true);
    const cleaned = this.phone.replace(/\D/g, '').slice(-10);

    this.authService.sendOtp(cleaned).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.otpSent.set(true);
        this.devOtpHint.set(res.devOtp || null);
        this.otpValue.set(res.devOtp || '');
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.error?.error || 'Could not send OTP. Check API connection.');
      },
    });
  }

  onOtpComplete(otp: string): void {
    this.otpValue.set(otp);
    this.submitAuth();
  }

  submitAuth(): void {
    const cleaned = this.phone.replace(/\D/g, '').slice(-10);
    const otp = this.otpValue();
    if (otp.length !== 6) {
      this.errorMsg.set('Enter the 6-digit verification code.');
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set(null);

    if (this.mode() === 'signup') {
      this.authService
        .signup({
          name: this.name.trim(),
          phone: cleaned,
          city: this.city.trim(),
          email: this.email.trim() || undefined,
          otp,
        })
        .subscribe({
          next: () => this.onAuthSuccess(),
          error: (err) => {
            this.isLoading.set(false);
            this.errorMsg.set(err?.error?.error || 'Could not create account.');
          },
        });
      return;
    }

    this.authService.loginWithOtp(cleaned, otp).subscribe({
      next: () => this.onAuthSuccess(),
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.error?.error || 'Invalid phone or OTP.');
      },
    });
  }

  private onAuthSuccess(): void {
    this.isLoading.set(false);
    if (this.authService.isAdmin() && !this.returnUrl.startsWith('/admin')) {
      this.router.navigateByUrl('/admin/dashboard');
      return;
    }
    this.router.navigateByUrl(this.returnUrl || '/home');
  }

  fillDemoUser(): void {
    this.switchMode('login');
    this.phone = '9876543210';
    this.otpSent.set(true);
    this.otpValue.set('123456');
    this.devOtpHint.set('123456');
  }

  fillDemoAdmin(): void {
    this.switchMode('login');
    this.phone = '9999999999';
    this.otpSent.set(true);
    this.otpValue.set('999999');
    this.devOtpHint.set('999999');
  }

  resetPhone(): void {
    this.otpSent.set(false);
    this.otpValue.set('');
    this.devOtpHint.set(null);
    this.errorMsg.set(null);
  }
}
