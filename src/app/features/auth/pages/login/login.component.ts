import { Component, OnDestroy, OnInit, computed, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { AuthService } from '../../../../core/auth/auth.service';
import { sanitizeReturnUrl } from '../../../../core/utils/security.util';
import {
  buildSignupRequest,
  cleanIndianPhone,
  isValidIndianPhone,
  mapAuthServerErrorToField,
  SignupFormFields,
  validatePasswordLoginFields,
} from '../../../../core/utils/auth-form.util';
import {
  clearFieldError,
  FieldErrorMap,
  focusAndScrollToField,
} from '../../../../core/utils/form-error.util';
import { KsOtpInputComponent } from '../../../../shared/components/ks-otp-input/ks-otp-input.component';
import { KsSignupFieldsComponent } from '../../../../shared/components/ks-signup-fields/ks-signup-fields.component';
import { JivenaMarkComponent } from '../../../../shared/components/jivena-mark/jivena-mark.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    InputTextModule,
    PasswordModule,
    KsOtpInputComponent,
    KsSignupFieldsComponent,
    JivenaMarkComponent,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit, OnDestroy {
  private readonly signupFieldsRef = viewChild<KsSignupFieldsComponent>('signupFormFields');

  mode = signal<'login' | 'signup'>('login');
  signupStep = signal<1 | 2>(1);
  loginMethod = signal<'password' | 'otp'>('password');
  forgotMode = signal<boolean>(false);

  phone = '';
  identifier = '';
  loginPassword = '';
  resetNewPassword = '';

  signupFields: SignupFormFields = {
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    address: '',
    country: 'India',
    state: '',
    city: '',
    pincode: '',
  };

  otpSent = signal<boolean>(false);
  maskedEmail = signal<string | null>(null);
  otpValue = signal<string>('');
  isLoading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
  fieldErrors = signal<FieldErrorMap>({});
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
    this.signupStep.set(1);
    this.forgotMode.set(false);
    this.otpSent.set(false);
    this.maskedEmail.set(null);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.fieldErrors.set({});
    this.signupFieldsRef()?.resetValidation();
    this.clearResendTimer();
  }

  switchLoginMethod(next: 'password' | 'otp'): void {
    if (next === 'otp' && !this.phone.trim()) {
      const trimmed = this.identifier.trim();
      if (trimmed && !trimmed.includes('@') && isValidIndianPhone(trimmed)) {
        this.phone = cleanIndianPhone(trimmed);
      }
    } else if (next === 'password' && !this.identifier.trim() && this.phone.trim()) {
      this.identifier = this.phone.trim();
    }
    this.loginMethod.set(next);
    this.forgotMode.set(false);
    this.otpSent.set(false);
    this.maskedEmail.set(null);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.fieldErrors.set({});
    this.clearResendTimer();
  }

  openForgotPassword(): void {
    const trimmed = this.identifier.trim();
    if (trimmed && !trimmed.includes('@') && isValidIndianPhone(trimmed)) {
      this.phone = cleanIndianPhone(trimmed);
    }
    this.forgotMode.set(true);
    this.otpSent.set(false);
    this.maskedEmail.set(null);
    this.otpValue.set('');
    this.resetNewPassword = '';
    this.errorMsg.set(null);
    this.fieldErrors.set({});
  }

  backToPasswordLogin(): void {
    this.loginMethod.set('password');
    this.forgotMode.set(false);
    this.otpSent.set(false);
    this.maskedEmail.set(null);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.fieldErrors.set({});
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

  onSignupStepChange(nextStep: 1 | 2): void {
    this.signupStep.set(nextStep);
    this.errorMsg.set(null);
  }

  onLoginPhoneInput(fieldKey?: string): void {
    if (fieldKey) {
      clearFieldError(this.fieldErrors, fieldKey);
    }
    if (this.errorMsg()) {
      this.errorMsg.set(null);
    }
  }

  onOtpChange(otp: string): void {
    this.otpValue.set(otp);
    clearFieldError(this.fieldErrors, 'auth-otp');
    if (this.errorMsg()) {
      this.errorMsg.set(null);
    }
  }

  private handleAuthApiError(fallback: string, err: { error?: { error?: string } }): void {
    const msg = err?.error?.error || fallback;
    const mapped = mapAuthServerErrorToField(
      { mode: this.mode(), otpSent: this.otpSent(), forgotMode: this.forgotMode() },
      msg
    );
    if (mapped.signupKey) {
      this.errorMsg.set(null);
      if (this.otpSent()) {
        this.otpSent.set(false);
      }
      this.signupFieldsRef()?.setServerFieldError(mapped.signupKey, msg);
      return;
    }
    if (mapped.authKey) {
      this.errorMsg.set(null);
      this.fieldErrors.update((prev) => ({ ...prev, [mapped.authKey!]: msg }));
      focusAndScrollToField(mapped.authKey);
      return;
    }
    this.errorMsg.set(msg);
  }

  switchToCustomerLogin(): void {
    this.returnUrl.set('/shop');
    this.mode.set('login');
    this.signupStep.set(1);
    this.errorMsg.set(null);
  }

  sendOtp(): void {
    let purpose: 'signup' | 'login' | 'reset' = 'login';
    let email: string | undefined;

    if (this.mode() === 'signup') {
      if (this.signupStep() === 1) {
        const step1 = this.signupFieldsRef()?.validateStepAndFocusFirst(1);
        if (step1?.firstError) {
          this.errorMsg.set(null);
          return;
        }
        this.errorMsg.set(null);
        this.signupStep.set(2);
        return;
      }

      const result = this.signupFieldsRef()?.validateAndFocusFirst();
      if (result?.firstError) {
        this.errorMsg.set(null);
        return;
      }
      this.phone = this.signupFields.phone;
      purpose = 'signup';
      email = this.signupFields.email.trim().toLowerCase();
    } else if (this.forgotMode()) {
      if (!isValidIndianPhone(this.phone)) {
        this.errorMsg.set(null);
        this.fieldErrors.set({ 'auth-phone': 'Enter your registered 10-digit mobile number.' });
        focusAndScrollToField('auth-phone');
        return;
      }
      purpose = 'reset';
    } else {
      if (this.loginMethod() === 'password') {
        this.submitPasswordLogin();
        return;
      }
      if (!isValidIndianPhone(this.phone)) {
        this.errorMsg.set(null);
        this.fieldErrors.set({ 'auth-phone': 'Enter a valid 10-digit Indian mobile number.' });
        focusAndScrollToField('auth-phone');
        return;
      }
      purpose = 'login';
    }

    this.errorMsg.set(null);
    this.fieldErrors.set({});
    this.isLoading.set(true);
    const cleaned = cleanIndianPhone(this.activePhone);

    this.authService.sendOtp(cleaned, { email, purpose }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.otpValue.set('');
        this.maskedEmail.set(res.maskedEmail ?? null);
        this.otpSent.set(true);
        this.startResendCooldown();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.handleAuthApiError('Could not send OTP to Gmail. Check API connection.', err);
      },
    });
  }

  submitPasswordLogin(): void {
    const validation = validatePasswordLoginFields(this.identifier, this.loginPassword);
    if (validation.firstKey) {
      this.errorMsg.set(null);
      this.fieldErrors.set(validation.errors);
      focusAndScrollToField(validation.firstKey);
      return;
    }

    const ident = this.identifier.trim();
    this.errorMsg.set(null);
    this.fieldErrors.set({});
    this.isLoading.set(true);

    this.authService.loginWithPassword(ident, this.loginPassword).subscribe({
      next: () => this.onAuthSuccess(),
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.error?.error || 'Invalid mobile/email or password.');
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
    if (!this.forgotMode()) {
      this.submitAuth();
    }
  }

  submitAuth(): void {
    const cleaned = cleanIndianPhone(this.phone);
    const otp = this.otpValue();
    const errors: FieldErrorMap = {};
    let firstKey: string | null = null;
    if (otp.length !== 6) {
      errors['auth-otp'] = 'Enter the 6-digit verification code.';
      firstKey = 'auth-otp';
    }

    if (this.forgotMode() && this.resetNewPassword.trim().length < 8) {
      errors['auth-resetPassword'] = 'Enter a new password of at least 8 characters.';
      if (!firstKey) firstKey = 'auth-resetPassword';
    }

    if (firstKey) {
      this.errorMsg.set(null);
      this.fieldErrors.set(errors);
      focusAndScrollToField(firstKey);
      return;
    }

    if (this.forgotMode()) {
      this.isLoading.set(true);
      this.errorMsg.set(null);
      this.fieldErrors.set({});
      this.authService.resetPassword(cleaned, otp, this.resetNewPassword).subscribe({
        next: () => this.onAuthSuccess(),
        error: (err) => {
          this.isLoading.set(false);
          this.handleAuthApiError('Could not reset password.', err);
        },
      });
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set(null);
    this.fieldErrors.set({});

    if (this.mode() === 'signup') {
      this.authService
        .signup(buildSignupRequest(this.signupFields, otp))
        .subscribe({
          next: () => this.onAuthSuccess(),
          error: (err) => {
            this.isLoading.set(false);
            this.handleAuthApiError('Could not create account.', err);
          },
        });
      return;
    }

    this.authService.loginWithOtp(cleaned, otp).subscribe({
      next: () => this.onAuthSuccess(),
      error: (err) => {
        this.isLoading.set(false);
        this.handleAuthApiError('Invalid mobile number or OTP.', err);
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
    this.maskedEmail.set(null);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.fieldErrors.set({});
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
