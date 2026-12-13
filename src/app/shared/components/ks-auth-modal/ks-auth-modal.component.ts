import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, effect, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { AuthModalService } from '../../../core/auth/auth-modal.service';
import { AuthService } from '../../../core/auth/auth.service';
import {
  buildSignupRequest,
  cleanIndianPhone,
  isValidIndianPhone,
  SignupFormFields,
} from '../../../core/utils/auth-form.util';
import { KsOtpInputComponent } from '../ks-otp-input/ks-otp-input.component';
import { KsSignupFieldsComponent } from '../ks-signup-fields/ks-signup-fields.component';

@Component({
  selector: 'app-ks-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TagModule, KsOtpInputComponent, KsSignupFieldsComponent],
  templateUrl: './ks-auth-modal.component.html',
  styleUrl: './ks-auth-modal.component.scss',
})
export class KsAuthModalComponent implements OnDestroy {
  private readonly authDialog = viewChild<ElementRef<HTMLDialogElement>>('authDialog');
  private readonly modalCard = viewChild<ElementRef<HTMLElement>>('modalCard');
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
  };

  otpSent = signal<boolean>(false);
  otpValue = signal<string>('');
  isLoading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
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
    this.otpSent.set(false);
    this.otpValue.set('');
    this.errorMsg.set(null);
    this.isLoading.set(false);
    this.signupFieldsRef()?.resetValidation();
    this.clearResendTimer();
  }

  switchMode(next: 'login' | 'signup'): void {
    this.resetForm(next);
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
    this.otpValue.set('');
    this.errorMsg.set(null);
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
