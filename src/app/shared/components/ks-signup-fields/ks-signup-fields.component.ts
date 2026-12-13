import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import {
  isValidIndianPhone,
  SignupFieldErrors,
  SignupFieldKey,
  SignupFormFields,
  SignupValidationResult,
  validateAllSignupFields,
  validateSignupField,
} from '../../../core/utils/auth-form.util';

@Component({
  selector: 'app-ks-signup-fields',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, TextareaModule],
  templateUrl: './ks-signup-fields.component.html',
  styleUrl: './ks-signup-fields.component.scss',
})
export class KsSignupFieldsComponent {
  @Input({ required: true }) fields!: SignupFormFields;
  @Input() idPrefix = 'signup';
  @Output() fieldsChange = new EventEmitter<SignupFormFields>();

  @ViewChildren('fieldControl') private fieldControls?: QueryList<ElementRef<HTMLElement>>;

  fieldErrors: SignupFieldErrors = {};
  private touchedFields = new Set<SignupFieldKey>();
  private submitted = false;

  get isValidPhone(): boolean {
    return isValidIndianPhone(this.fields.phone);
  }

  onFieldInput(key: SignupFieldKey): void {
    this.fieldsChange.emit(this.fields);
    if (this.fieldErrors[key]) {
      const err = validateSignupField(key, this.fields);
      if (!err) {
        const next = { ...this.fieldErrors };
        delete next[key];
        this.fieldErrors = next;
      } else if (this.submitted) {
        this.fieldErrors = { ...this.fieldErrors, [key]: err };
      }
    }
  }

  onFieldBlur(key: SignupFieldKey): void {
    this.touchedFields.add(key);
    const val = this.fields[key] ?? '';
    if (!this.submitted && val.trim().length === 0) {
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

  validateAndFocusFirst(): SignupValidationResult {
    this.submitted = true;
    const result = validateAllSignupFields(this.fields);
    this.fieldErrors = result.errors;

    if (result.firstInvalidKey) {
      const target = this.fieldControls?.find(
        (ref) => ref.nativeElement.getAttribute('data-field-key') === result.firstInvalidKey
      );
      target?.nativeElement.focus();
    }

    return result;
  }

  resetValidation(): void {
    this.submitted = false;
    this.touchedFields.clear();
    this.fieldErrors = {};
  }
}
