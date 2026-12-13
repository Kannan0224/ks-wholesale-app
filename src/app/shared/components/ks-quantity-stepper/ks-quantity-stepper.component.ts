import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-ks-quantity-stepper',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ks-quantity-stepper.component.html',
  styleUrl: './ks-quantity-stepper.component.scss'
})
export class KsQuantityStepperComponent {
  @Input() value: number = 0;
  @Input() min: number = 0;
  @Input() max: number = 999;
  @Input() step: number = 1;
  @Input() unit: string = '';
  @Input() compact: boolean = false;
  @Input() itemName: string = '';

  @Output() valueChange = new EventEmitter<number>();

  get showTrashOnDecrement(): boolean {
    return this.min === 0 && this.value <= 1;
  }

  get decrementAriaLabel(): string {
    if (this.showTrashOnDecrement) {
      return this.itemName ? `Remove ${this.itemName}` : 'Remove item';
    }
    return this.itemName ? `Decrease quantity of ${this.itemName}` : 'Decrease quantity';
  }

  get incrementAriaLabel(): string {
    return this.itemName ? `Increase quantity of ${this.itemName}` : 'Increase quantity';
  }

  get inputAriaLabel(): string {
    return this.itemName ? `Quantity for ${this.itemName}` : 'Quantity';
  }

  decrement(): void {
    const next = Math.max(this.min, this.value - this.step);
    if (next !== this.value) {
      this.value = next;
      this.valueChange.emit(this.value);
    }
  }

  increment(): void {
    const next = Math.min(this.max, this.value + this.step);
    if (next !== this.value) {
      this.value = next;
      this.valueChange.emit(this.value);
    }
  }

  onInputChange(val: number | string | null): void {
    if (val === '' || val === null || val === undefined) {
      return;
    }
    const num = Math.floor(Number(val));
    if (!Number.isFinite(num)) {
      return;
    }
    const floorMin = this.min === 0 ? 1 : this.min;
    const clamped = Math.max(floorMin, Math.min(this.max, num));
    if (clamped !== this.value) {
      this.value = clamped;
      this.valueChange.emit(this.value);
    }
  }

  onInputBlur(inputEl: HTMLInputElement): void {
    const floorMin = this.min === 0 ? 1 : this.min;
    const num = Math.floor(Number(inputEl.value));
    const safeVal = Number.isFinite(num) && num >= floorMin ? Math.min(this.max, num) : Math.max(floorMin, this.value);
    this.value = safeVal;
    inputEl.value = String(safeVal);
  }
}
