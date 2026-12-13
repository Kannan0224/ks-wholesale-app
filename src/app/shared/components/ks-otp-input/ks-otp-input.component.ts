import { Component, Input, Output, EventEmitter, ElementRef, ViewChildren, QueryList, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ks-otp-input',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ks-otp-input.component.html',
  styleUrl: './ks-otp-input.component.scss'
})
export class KsOtpInputComponent implements AfterViewInit, OnChanges {
  @Input() length: number = 6;
  @Input() prefillValue: string = '';
  @Input() disabled: boolean = false;
  @Output() otpComplete = new EventEmitter<string>();
  @Output() otpChange = new EventEmitter<string>();

  @ViewChildren('otpInput') inputs!: QueryList<ElementRef<HTMLInputElement>>;

  private lastEmitted = '';
  digits: string[] = [];

  constructor() {
    this.digits = new Array(this.length).fill('');
  }

  trackByIndex(index: number): number {
    return index;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['length']) {
      const nextLength = Math.max(1, Number(changes['length'].currentValue) || 6);
      if (this.digits.length !== nextLength) {
        this.digits = Array.from({ length: nextLength }, (_, i) => this.digits[i] ?? '');
      }
    }

    if (changes['prefillValue']) {
      const raw = String(changes['prefillValue'].currentValue ?? '');
      const clean = raw.replace(/\D/g, '').slice(0, this.length);
      if (clean !== this.lastEmitted) {
        this.applyDigits(clean, false);
      }
    }
  }

  ngAfterViewInit(): void {
    this.syncDomInputs();
    if (!this.digits.some(Boolean) && this.inputs?.first) {
      queueMicrotask(() => this.inputs.first?.nativeElement.focus());
    }
  }

  setValue(value: string, emitComplete: boolean = true): void {
    const clean = String(value ?? '').replace(/\D/g, '').slice(0, this.length);
    this.applyDigits(clean, emitComplete);
  }

  private applyDigits(clean: string, emitComplete: boolean): void {
    for (let i = 0; i < this.length; i++) {
      this.digits[i] = clean[i] ?? '';
    }
    this.syncDomInputs();
    this.emitValues(emitComplete);
  }

  private syncDomInputs(): void {
    const inputArr = this.inputs?.toArray() ?? [];
    for (let i = 0; i < this.length; i++) {
      if (inputArr[i]) {
        inputArr[i].nativeElement.value = this.digits[i] ?? '';
      }
    }
  }

  onInput(event: Event, index: number): void {
    if (this.disabled) return;
    const target = event.target as HTMLInputElement;
    const prev = this.digits[index] ?? '';
    const val = target.value.replace(/\D/g, '');
    const inputArr = this.inputs?.toArray() ?? [];

    if (val.length === 0) {
      this.digits[index] = '';
      target.value = '';
      this.emitValues();
      return;
    }

    if (val.length > 1) {
      // User typed a single new digit into an already-filled box
      if (prev && val.length === 2) {
        const nextChar = val[0] === prev ? val[1] : val[0];
        this.digits[index] = nextChar;
        target.value = nextChar;
        if (index < this.length - 1) {
          inputArr[index + 1]?.nativeElement.focus();
        }
        this.emitValues();
        return;
      }

      // Multi-digit OS/browser OTP autofill or paste
      const startIndex = val.length >= this.length ? 0 : index;
      const slice = val.slice(0, this.length - startIndex);
      slice.split('').forEach((char, offset) => {
        this.digits[startIndex + offset] = char;
      });
      this.syncDomInputs();
      const focusIdx = Math.min(startIndex + slice.length, this.length - 1);
      inputArr[focusIdx]?.nativeElement.focus();
      this.emitValues();
      return;
    }

    this.digits[index] = val;
    target.value = val;
    if (index < this.length - 1) {
      inputArr[index + 1]?.nativeElement.focus();
    }
    this.emitValues();
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    const inputArr = this.inputs?.toArray() ?? [];
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      inputArr[index - 1]?.nativeElement.focus();
      return;
    }
    if (event.key === 'ArrowRight' && index < this.length - 1) {
      event.preventDefault();
      inputArr[index + 1]?.nativeElement.focus();
      return;
    }
    if (event.key === 'Backspace' && !this.digits[index] && index > 0) {
      event.preventDefault();
      this.digits[index - 1] = '';
      if (inputArr[index - 1]) {
        inputArr[index - 1].nativeElement.value = '';
        inputArr[index - 1].nativeElement.focus();
      }
      this.emitValues();
    }
  }

  onPaste(event: ClipboardEvent, index: number = 0): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') || '';
    const cleanNumbers = pasted.replace(/\D/g, '').slice(0, this.length);

    if (cleanNumbers.length > 0) {
      const startIndex = cleanNumbers.length >= this.length ? 0 : index;
      const slice = cleanNumbers.slice(0, this.length - startIndex);
      slice.split('').forEach((char, offset) => {
        this.digits[startIndex + offset] = char;
      });
      this.syncDomInputs();
      const inputArr = this.inputs?.toArray() ?? [];
      const nextFocus = Math.min(startIndex + slice.length, this.length - 1);
      inputArr[nextFocus]?.nativeElement.focus();
      this.emitValues();
    }
  }

  private emitValues(emitComplete: boolean = true): void {
    const fullOtp = this.digits.join('');
    if (fullOtp !== this.lastEmitted) {
      this.lastEmitted = fullOtp;
      this.otpChange.emit(fullOtp);
    }
    if (emitComplete && fullOtp.length === this.length && !this.digits.includes('')) {
      this.otpComplete.emit(fullOtp);
    }
  }

  clear(): void {
    this.digits.fill('');
    this.syncDomInputs();
    this.inputs?.first?.nativeElement.focus();
    this.emitValues(false);
  }
}
