import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ks-bottom-sheet',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ks-bottom-sheet.component.html',
  styleUrl: './ks-bottom-sheet.component.scss'
})
export class KsBottomSheetComponent {
  @Input() visible: boolean = false;
  @Input() title: string = '';
  @Input() subtitle?: string;
  @Input() maxHeight: string = '85vh';

  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('sheet-backdrop')) {
      this.close();
    }
  }
}
