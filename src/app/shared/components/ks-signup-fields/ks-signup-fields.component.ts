import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { TextareaModule } from 'primeng/textarea';
import {
  isValidEmail,
  isValidIndianPhone,
  SIGNUP_ACCOUNT_ORDER,
  SignupFieldErrors,
  SignupFieldKey,
  SignupFormFields,
  SignupValidationResult,
  validateAccountSignupFields,
  validateAddressSignupFields,
  validateAllSignupFields,
  validateSignupField,
} from '../../../core/utils/auth-form.util';
import { focusAndScrollToField } from '../../../core/utils/form-error.util';

@Component({
  selector: 'app-ks-signup-fields',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, PasswordModule, TextareaModule],
  templateUrl: './ks-signup-fields.component.html',
  styleUrl: './ks-signup-fields.component.scss',
})
export class KsSignupFieldsComponent {
  @Input({ required: true }) fields!: SignupFormFields;
  @Input() idPrefix = 'signup';
  @Input() disabled = false;
  @Input() step: 1 | 2 = 1;
  @Output() fieldsChange = new EventEmitter<SignupFormFields>();
  @Output() stepChange = new EventEmitter<1 | 2>();

  constructor(private hostEl: ElementRef<HTMLElement>) {}

  fieldErrors: SignupFieldErrors = {};
  private touchedFields = new Set<SignupFieldKey>();
  private submittedStep = 0;

  get isValidPhone(): boolean {
    return isValidIndianPhone(this.fields.phone);
  }

  get isValidEmailFormat(): boolean {
    return isValidEmail(this.fields.email);
  }

  goToStep(next: 1 | 2): void {
    if (this.disabled || next === this.step) {
      return;
    }
    this.step = next;
    this.stepChange.emit(next);
  }

  onFieldInput(key: SignupFieldKey): void {
    this.fieldsChange.emit(this.fields);
    if (this.fieldErrors[key]) {
      const err = validateSignupField(key, this.fields);
      if (!err) {
        const next = { ...this.fieldErrors };
        delete next[key];
        this.fieldErrors = next;
      } else if (this.submittedStep >= this.step) {
        this.fieldErrors = { ...this.fieldErrors, [key]: err };
      }
    }
    if (key === 'password' && this.fieldErrors.confirmPassword) {
      const confirmErr = validateSignupField('confirmPassword', this.fields);
      const next = { ...this.fieldErrors };
      if (!confirmErr) {
        delete next.confirmPassword;
      } else {
        next.confirmPassword = confirmErr;
      }
      this.fieldErrors = next;
    }
  }

  onFieldBlur(key: SignupFieldKey): void {
    this.touchedFields.add(key);
    const val = this.fields[key] ?? '';
    if (this.submittedStep < this.step && val.trim().length === 0) {
      return;
    }
    const err = validateSignupField(key, this.fields);
    if (err) {
      this.fieldErrors = { ...this.fieldErrors, [key]: err };
    } else if (this.fieldErrors[key]) {
      const next = { ...this.fieldErrors };
      delete next[key];
      this.fieldErrors = next;
    }
  }

  private focusInvalidField(key: SignupFieldKey | null): void {
    if (!key) {
      return;
    }
    focusAndScrollToField(key, this.hostEl.nativeElement);
  }

  /**
   * Surfaces a backend validation conflict directly beneath the matching signup field and scrolls to it.
   */
  setServerFieldError(key: SignupFieldKey, message: string): void {
    const neededStep: 1 | 2 = SIGNUP_ACCOUNT_ORDER.includes(key) ? 1 : 2;
    this.submittedStep = Math.max(this.submittedStep, neededStep);
    if (this.step !== neededStep) {
      this.step = neededStep;
      this.stepChange.emit(neededStep);
    }
    this.fieldErrors = { ...this.fieldErrors, [key]: message };
    this.focusInvalidField(key);
  }

  validateStepAndFocusFirst(targetStep: 1 | 2): SignupValidationResult {
    this.submittedStep = Math.max(this.submittedStep, targetStep);
    const result =
      targetStep === 1
        ? validateAccountSignupFields(this.fields)
        : validateAddressSignupFields(this.fields);
    this.fieldErrors = { ...this.fieldErrors, ...result.errors };
    this.focusInvalidField(result.firstInvalidKey);
    return result;
  }

  validateAndFocusFirst(): SignupValidationResult {
    this.submittedStep = 2;
    const result = validateAllSignupFields(this.fields);
    this.fieldErrors = result.errors;

    if (result.firstInvalidKey) {
      const neededStep: 1 | 2 = SIGNUP_ACCOUNT_ORDER.includes(result.firstInvalidKey) ? 1 : 2;
      if (this.step !== neededStep) {
        this.step = neededStep;
        this.stepChange.emit(neededStep);
      }
      this.focusInvalidField(result.firstInvalidKey);
    }

    return result;
  }

  resetValidation(): void {
    this.submittedStep = 0;
    this.touchedFields.clear();
    this.fieldErrors = {};
  }
}
