import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { KsOtpInputComponent } from '../../../../shared/components/ks-otp-input/ks-otp-input.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, KsOtpInputComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  mobile = signal<string>('');
  cleanMobile = signal<string>('');
  otp = signal<string>('');
  otpSent = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  currentLang = signal<'en' | 'ta'>('en');
  demoOtpCode = signal<string>('');

  resendSeconds = signal<number>(0);
  private timerRef: any;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  toggleLanguage(): void {
    this.currentLang.update(l => l === 'en' ? 'ta' : 'en');
  }

  setDemoMerchant(): void {
    this.mobile.set('98765 43210');
    this.cleanMobile.set('9876543210');
    this.otpSent.set(true);
    this.demoOtpCode.set('123456');
    this.otp.set('123456');
    this.isLoading.set(true);
    this.authService.loginWithOtp('9876543210', '123456').subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/home']);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Failed to login as merchant.');
      }
    });
  }

  setDemoAdmin(): void {
    this.mobile.set('99999 99999');
    this.cleanMobile.set('9999999999');
    this.otpSent.set(true);
    this.demoOtpCode.set('999999');
    this.otp.set('999999');
    this.isLoading.set(true);
    this.authService.loginWithOtp('9999999999', '999999').subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/admin/dashboard']);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Failed to login as admin.');
      }
    });
  }

  onMobileInput(val: string): void {
    const raw = val.replace(/[^0-9]/g, '').slice(0, 10);
    this.cleanMobile.set(raw);
    if (raw.length > 5) {
      this.mobile.set(`${raw.slice(0, 5)} ${raw.slice(5)}`);
    } else {
      this.mobile.set(raw);
    }
  }

  sendOtp(): void {
    if (this.cleanMobile().length < 10) {
      this.errorMessage.set('Please enter a valid 10-digit mobile number');
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set('');
    const isAdmin = this.cleanMobile().startsWith('99999');
    const expectedOtp = isAdmin ? '999999' : '123456';

    this.authService.sendOtp(this.cleanMobile()).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.otpSent.set(true);
        this.demoOtpCode.set(expectedOtp);
        this.otp.set(expectedOtp);
        this.startResendCountdown();
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Failed to send OTP. Try again.');
      }
    });
  }

  onOtpChange(code: string): void {
    this.otp.set(code);
    this.errorMessage.set('');
  }

  onOtpComplete(code: string): void {
    this.otp.set(code);
    this.verifyLogin();
  }

  verifyLogin(): void {
    const code = this.otp();
    if (!code || code.length < 6) {
      this.errorMessage.set('Please enter the 6-digit OTP');
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.authService.loginWithOtp(this.cleanMobile(), code).subscribe({
      next: res => {
        this.isLoading.set(false);
        if (res.user.role === 'admin' || this.cleanMobile().startsWith('99999')) {
          this.router.navigate(['/admin/dashboard']);
        } else {
          this.router.navigate(['/home']);
        }
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Invalid OTP. Please try again.');
      }
    });
  }

  private startResendCountdown(): void {
    this.resendSeconds.set(30);
    if (this.timerRef) clearInterval(this.timerRef);
    this.timerRef = setInterval(() => {
      if (this.resendSeconds() > 0) {
        this.resendSeconds.update(s => s - 1);
      } else {
        clearInterval(this.timerRef);
      }
    }, 1000);
  }
}
