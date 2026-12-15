import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, effect, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { AuthModalService } from '../../../core/auth/auth-modal.service';
import { AuthService } from '../../../core/auth/auth.service';
import {
  buildSignupRequest,
  cleanIndianPhone,
  isValidIndianPhone,
  mapAuthServerErrorToField,
  SignupFormFields,
  validatePasswordLoginFields,
} from '../../../core/utils/auth-form.util';
import {
  clearFieldError,
  FieldErrorMap,
  focusAndScrollToField,
} from '../../../core/utils/form-error.util';
import { KsOtpInputComponent } from '../ks-otp-input/ks-otp-input.component';
import { KsSignupFieldsComponent } from '../ks-signup-fields/ks-signup-fields.component';
import { JivenaMarkComponent } from '../jivena-mark/jivena-mark.component';

@Component({
  selector: 'app-ks-auth-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputTextModule,
    PasswordModule,
    KsOtpInputComponent,
    KsSignupFieldsComponent,
    JivenaMarkComponent,
  ],
  templateUrl: './ks-auth-modal.component.html',
  styleUrl: './ks-auth-modal.component.scss',
})
export class KsAuthModalComponent implements OnDestroy {
  private readonly authDialog = viewChild<ElementRef<HTMLDialogElement>>('authDialog');
  private readonly modalCard = viewChild<ElementRef<HTMLElement>>('modalCard');
  private readonly authPanel = viewChild<ElementRef<HTMLElement>>('authPanel');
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

  private resendTimerId: ReturnType<typeof setInterval> | null = null;
  private pointerDownOutside = false;

  constructor(
    public authModal: AuthModalService,
    private authService: AuthService,
    private router: Router
  ) {
    effect(() => {
      const open = this.authModal.isOpen();
      const dialogEl = this.authDialog()?.nativeElement;
      if (!dialogEl) {
        return;
      }

      if (open && !dialogEl.open) {
        this.resetForm(this.authModal.initialMode());
        dialogEl.showModal();
      } else if (!open && dialogEl.open) {
        this.clearResendTimer();
        dialogEl.close();
      }
    });
  }

  ngOnDestroy(): void {
    this.clearResendTimer();
  }

  private resetForm(targetMode: 'login' | 'signup'): void {
    const prevMode = this.mode();
    if (prevMode === 'login' && targetMode === 'signup' && this.phone.trim()) {
      this.signupFields.phone = this.phone;
    } else if (prevMode === 'signup' && targetMode === 'login' && this.signupFields.phone.trim()) {
      this.phone = this.signupFields.phone;
    }
    this.mode.set(targetMode);
    this.signupStep.set(1);
    this.forgotMode.set(false);
    this.otpSent.set(false);
    this.maskedEmail.set(null);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.fieldErrors.set({});
    this.isLoading.set(false);
    this.signupFieldsRef()?.resetValidation();
    this.clearResendTimer();
    const panel = this.authPanel()?.nativeElement;
    if (panel) {
      panel.scrollTop = 0;
    }
  }

  switchMode(next: 'login' | 'signup'): void {
    this.resetForm(next);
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
    const panel = this.authPanel()?.nativeElement;
    if (panel) {
      panel.scrollTop = 0;
    }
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
    const panelRoot = this.modalCard()?.nativeElement ?? null;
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
      focusAndScrollToField(mapped.authKey, panelRoot);
      return;
    }
    this.errorMsg.set(msg);
  }

  sendOtp(): void {
    let purpose: 'signup' | 'login' | 'reset' = 'login';
    let email: string | undefined;
    const panelRoot = this.modalCard()?.nativeElement ?? null;

    if (this.mode() === 'signup') {
      if (this.signupStep() === 1) {
        const step1 = this.signupFieldsRef()?.validateStepAndFocusFirst(1);
        if (step1?.firstError) {
          this.errorMsg.set(null);
          return;
        }
        this.errorMsg.set(null);
        this.signupStep.set(2);
        const panel = this.authPanel()?.nativeElement;
        if (panel) {
          panel.scrollTop = 0;
        }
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
        focusAndScrollToField('auth-phone', panelRoot);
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
        focusAndScrollToField('auth-phone', panelRoot);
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
      focusAndScrollToField(validation.firstKey, this.modalCard()?.nativeElement ?? null);
      return;
    }

    const ident = this.identifier.trim();
    this.errorMsg.set(null);
    this.fieldErrors.set({});
    this.isLoading.set(true);

    this.authService.loginWithPassword(ident, this.loginPassword).subscribe({
      next: () => this.onSuccess(),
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
      focusAndScrollToField(firstKey, this.modalCard()?.nativeElement ?? null);
      return;
    }

    if (this.forgotMode()) {
      this.isLoading.set(true);
      this.errorMsg.set(null);
      this.fieldErrors.set({});
      this.authService.resetPassword(cleaned, otp, this.resetNewPassword).subscribe({
        next: () => this.onSuccess(),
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
          next: () => this.onSuccess(),
          error: (err) => {
            this.isLoading.set(false);
            this.handleAuthApiError('Could not create account.', err);
          },
        });
      return;
    }

    this.authService.loginWithOtp(cleaned, otp).subscribe({
      next: () => this.onSuccess(),
      error: (err) => {
        this.isLoading.set(false);
        this.handleAuthApiError('Invalid mobile number or OTP.', err);
      },
    });
  }

  private onSuccess(): void {
    this.isLoading.set(false);
    this.clearResendTimer();
    if (this.authService.isAdmin()) {
      this.authModal.close();
      this.router.navigate(['/admin/dashboard']);
      return;
    }
    this.authModal.completeSuccess();
  }

  resetPhone(): void {
    this.otpSent.set(false);
    this.maskedEmail.set(null);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.fieldErrors.set({});
    this.clearResendTimer();
  }

  onDialogPointerDown(event: PointerEvent): void {
    const cardEl = this.modalCard()?.nativeElement;
    this.pointerDownOutside = !!cardEl && !cardEl.contains(event.target as Node);
  }

  onDialogPointerUp(event: PointerEvent): void {
    const cardEl = this.modalCard()?.nativeElement;
    const isOutside = !!cardEl && !cardEl.contains(event.target as Node);
    if (this.pointerDownOutside && isOutside) {
      this.closeModal();
    }
    this.pointerDownOutside = false;
  }

  onNativeClose(): void {
    this.clearResendTimer();
    if (this.authModal.isOpen()) {
      this.authModal.close();
    }
  }

  closeModal(): void {
    this.clearResendTimer();
    this.authModal.close();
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
