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

  @Output() valueChange = new EventEmitter<number>();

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

  onInputChange(val: number): void {
    let parsed = Number(val) || this.min;
    parsed = Math.max(this.min, Math.min(this.max, parsed));
    this.value = parsed;
    this.valueChange.emit(this.value);
  }
}
