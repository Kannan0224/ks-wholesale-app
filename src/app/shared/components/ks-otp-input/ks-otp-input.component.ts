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
  @Output() otpComplete = new EventEmitter<string>();
  @Output() otpChange = new EventEmitter<string>();

  @ViewChildren('otpInput') inputs!: QueryList<ElementRef<HTMLInputElement>>;

  digits: string[] = [];

  constructor() {
    this.digits = new Array(6).fill('');
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['length'] && !changes['length'].firstChange) {
      this.digits = new Array(this.length).fill('');
    }
    if (changes['prefillValue']) {
      const val = (changes['prefillValue'].currentValue || '').replace(/[^0-9]/g, '');
      if (val.length > 0) {
        // Wait for view to be ready
        setTimeout(() => this.setValue(val), 50);
      }
    }
  }

  ngAfterViewInit(): void {
    // If prefillValue was set before view init, apply it now
    if (this.prefillValue) {
      setTimeout(() => this.setValue(this.prefillValue), 150);
    } else if (this.inputs && this.inputs.first) {
      setTimeout(() => this.inputs.first.nativeElement.focus(), 150);
    }
  }

  setValue(value: string): void {
    const clean = value.replace(/[^0-9]/g, '').slice(0, this.length);
    this.digits = new Array(this.length).fill('');
    const inputArr = this.inputs?.toArray() || [];
    clean.split('').forEach((char, i) => {
      if (i < this.length) {
        this.digits[i] = char;
        if (inputArr[i]) inputArr[i].nativeElement.value = char;
      }
    });
    this.emitValues();
  }

  onInput(event: Event, index: number): void {
    const target = event.target as HTMLInputElement;
    const val = target.value.replace(/[^0-9]/g, '');

    if (val.length > 0) {
      this.digits[index] = val.slice(-1);
      target.value = this.digits[index];
      // Focus next
      if (index < this.length - 1) {
        const inputArr = this.inputs.toArray();
        inputArr[index + 1].nativeElement.focus();
      }
    } else {
      this.digits[index] = '';
    }

    this.emitValues();
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace') {
      if (!this.digits[index] && index > 0) {
        const inputArr = this.inputs.toArray();
        this.digits[index - 1] = '';
        inputArr[index - 1].nativeElement.value = '';
        inputArr[index - 1].nativeElement.focus();
        this.emitValues();
      }
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') || '';
    const cleanNumbers = pasted.replace(/[^0-9]/g, '').slice(0, this.length);

    if (cleanNumbers.length > 0) {
      const inputArr = this.inputs.toArray();
      cleanNumbers.split('').forEach((char, i) => {
        if (i < this.length) {
          this.digits[i] = char;
          if (inputArr[i]) inputArr[i].nativeElement.value = char;
        }
      });
      const nextFocus = Math.min(cleanNumbers.length, this.length - 1);
      if (inputArr[nextFocus]) inputArr[nextFocus].nativeElement.focus();
      this.emitValues();
    }
  }

  private emitValues(): void {
    const fullOtp = this.digits.join('');
    this.otpChange.emit(fullOtp);
    if (fullOtp.length === this.length && !this.digits.includes('')) {
      this.otpComplete.emit(fullOtp);
    }
  }

  clear(): void {
    this.digits = new Array(this.length).fill('');
    this.inputs.forEach(input => input.nativeElement.value = '');
    if (this.inputs.first) this.inputs.first.nativeElement.focus();
    this.emitValues();
  }
}
