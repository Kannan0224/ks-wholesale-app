import { Component, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthModalService } from '../../../core/auth/auth-modal.service';
import { KsOtpInputComponent } from '../ks-otp-input/ks-otp-input.component';

@Component({
  selector: 'app-ks-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, KsOtpInputComponent],
  templateUrl: './ks-auth-modal.component.html',
  styleUrl: './ks-auth-modal.component.scss',
})
export class KsAuthModalComponent {
  mode = signal<'login' | 'signup'>('login');
  name = '';
  phone = '';
  city = '';

  otpSent = signal<boolean>(false);
  otpValue = signal<string>('');
  devOtpHint = signal<string | null>(null);
  isLoading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  constructor(
    public authModal: AuthModalService,
    private authService: AuthService,
    private router: Router
  ) {
    effect(() => {
      if (this.authModal.isOpen()) {
        this.mode.set(this.authModal.initialMode());
        this.otpSent.set(false);
        this.otpValue.set('');
        this.devOtpHint.set(null);
        this.errorMsg.set(null);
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
          otp,
        })
        .subscribe({
          next: () => this.onSuccess(),
          error: (err) => {
            this.isLoading.set(false);
            this.errorMsg.set(err?.error?.error || 'Could not create account.');
          },
        });
      return;
    }

    this.authService.loginWithOtp(cleaned, otp).subscribe({
      next: () => this.onSuccess(),
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.error?.error || 'Invalid mobile number or OTP.');
      },
    });
  }

  private onSuccess(): void {
    this.isLoading.set(false);
    if (this.authService.isAdmin()) {
      this.authModal.close();
      this.router.navigate(['/admin/dashboard']);
      return;
    }
    this.authModal.completeSuccess();
  }

  fillDemoCustomer(): void {
    this.switchMode('login');
    this.phone = '9876543210';
    this.otpSent.set(true);
    this.otpValue.set('123456');
    this.devOtpHint.set('123456');
  }

  resetPhone(): void {
    this.otpSent.set(false);
    this.otpValue.set('');
    this.devOtpHint.set(null);
    this.errorMsg.set(null);
  }
}
