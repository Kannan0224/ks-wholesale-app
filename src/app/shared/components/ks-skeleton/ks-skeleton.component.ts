import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ks-skeleton',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ks-skeleton.component.html',
  styleUrl: './ks-skeleton.component.scss'
})
export class KsSkeletonComponent {
  @Input() type: 'card' | 'text' | 'avatar' | 'rect' = 'rect';
  @Input() width: string = '100%';
  @Input() height: string = '20px';
  @Input() borderRadius: string = '8px';
  @Input() count: number = 1;

  get countArray(): number[] {
    return Array.from({ length: this.count }, (_, i) => i);
  }
}
