import { Component, OnDestroy, OnInit, computed, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../../../../core/auth/auth.service';
import { sanitizeReturnUrl } from '../../../../core/utils/security.util';
import {
  buildSignupRequest,
  cleanIndianPhone,
  isValidIndianPhone,
  SignupFormFields,
} from '../../../../core/utils/auth-form.util';
import { KsOtpInputComponent } from '../../../../shared/components/ks-otp-input/ks-otp-input.component';
import { KsSignupFieldsComponent } from '../../../../shared/components/ks-signup-fields/ks-signup-fields.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TagModule,
    KsOtpInputComponent,
    KsSignupFieldsComponent,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit, OnDestroy {
  private readonly signupFieldsRef = viewChild<KsSignupFieldsComponent>('signupFormFields');

  mode = signal<'login' | 'signup'>('login');

  phone = '';
  signupFields: SignupFormFields = {
    name: '',
    phone: '',
    address: '',
    country: 'India',
    state: '',
    city: '',
    pincode: '',
    email: '',
  };

  otpSent = signal<boolean>(false);
  otpValue = signal<string>('');
  isLoading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
  resendCooldown = signal<number>(0);
  returnUrl = signal<string>('/shop');
  isAdminSignIn = computed(() => this.returnUrl().startsWith('/admin'));

  private resendTimerId: ReturnType<typeof setInterval> | null = null;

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
        this.returnUrl.set(sanitizeReturnUrl(params['returnUrl']));
      }
      if (params['mode'] === 'signup' && !this.isAdminSignIn()) {
        this.mode.set('signup');
      }
    });
  }

  ngOnDestroy(): void {
    this.clearResendTimer();
  }

  switchMode(next: 'login' | 'signup'): void {
    const prevMode = this.mode();
    if (prevMode === 'login' && next === 'signup' && this.phone.trim()) {
      this.signupFields.phone = this.phone;
    } else if (prevMode === 'signup' && next === 'login' && this.signupFields.phone.trim()) {
      this.phone = this.signupFields.phone;
    }
    this.mode.set(next);
    this.otpSent.set(false);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.signupFieldsRef()?.resetValidation();
    this.clearResendTimer();
  }

  get activePhone(): string {
    return this.mode() === 'signup' ? this.signupFields.phone : this.phone;
  }

  get isValidPhone(): boolean {
    return isValidIndianPhone(this.activePhone);
  }

  onSignupFieldsChange(): void {
    if (this.errorMsg()) {
      this.errorMsg.set(null);
    }
  }

  onLoginPhoneInput(): void {
    if (this.errorMsg()) {
      this.errorMsg.set(null);
    }
  }

  switchToCustomerLogin(): void {
    this.returnUrl.set('/shop');
    this.mode.set('login');
    this.errorMsg.set(null);
  }

  sendOtp(): void {
    if (this.mode() === 'signup') {
      const result = this.signupFieldsRef()?.validateAndFocusFirst();
      if (result?.firstError) {
        this.errorMsg.set(result.firstError);
        return;
      }
      this.phone = this.signupFields.phone;
    } else if (!isValidIndianPhone(this.phone)) {
      this.errorMsg.set('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    this.errorMsg.set(null);
    this.isLoading.set(true);
    const cleaned = cleanIndianPhone(this.activePhone);

    this.authService.sendOtp(cleaned).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.otpValue.set('');
        this.otpSent.set(true);
        this.startResendCooldown();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.error?.error || 'Could not send OTP. Check API connection.');
      },
    });
  }

  resendOtp(): void {
    if (this.resendCooldown() > 0 || this.isLoading()) {
      return;
    }
    this.sendOtp();
  }

  onOtpComplete(otp: string): void {
    this.otpValue.set(otp);
    this.submitAuth();
  }

  submitAuth(): void {
    const cleaned = cleanIndianPhone(this.phone);
    const otp = this.otpValue();
    if (otp.length !== 6) {
      this.errorMsg.set('Enter the 6-digit verification code.');
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set(null);

    if (this.mode() === 'signup') {
      this.authService
        .signup(buildSignupRequest(this.signupFields, otp))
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
    this.clearResendTimer();
    const target = sanitizeReturnUrl(this.returnUrl(), '/shop');
    if (this.authService.isAdmin() && !target.startsWith('/admin')) {
      this.router.navigateByUrl('/admin/dashboard');
      return;
    }
    this.router.navigateByUrl(target);
  }

  resetPhone(): void {
    this.otpSent.set(false);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.clearResendTimer();
  }

  private startResendCooldown(): void {
    this.clearResendTimer();
    this.resendCooldown.set(30);
    this.resendTimerId = setInterval(() => {
      const next = this.resendCooldown() - 1;
      if (next <= 0) {
        this.clearResendTimer();
      } else {
        this.resendCooldown.set(next);
      }
    }, 1000);
  }

  private clearResendTimer(): void {
    if (this.resendTimerId) {
      clearInterval(this.resendTimerId);
      this.resendTimerId = null;
    }
    this.resendCooldown.set(0);
  }
}
