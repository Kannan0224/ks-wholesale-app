import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ks-dispatch-timer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ks-dispatch-timer.component.html',
  styleUrl: './ks-dispatch-timer.component.scss'
})
export class KsDispatchTimerComponent implements OnInit, OnDestroy {
  hours: string = '02';
  minutes: string = '45';
  seconds: string = '00';
  private timerInterval: any;

  ngOnInit(): void {
    this.calculateCountdown();
    this.timerInterval = setInterval(() => this.calculateCountdown(), 1000);
  }

  ngOnDestroy(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  private calculateCountdown(): void {
    const now = new Date();
    // Daily dispatch cutoff target: 21:00 (9:00 PM)
    const cutoff = new Date();
    cutoff.setHours(21, 0, 0, 0);

    if (now.getTime() > cutoff.getTime()) {
      cutoff.setDate(cutoff.getDate() + 1);
    }

    const diffMs = cutoff.getTime() - now.getTime();
    const h = Math.floor(diffMs / (1000 * 60 * 60));
    const m = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diffMs % (1000 * 60)) / 1000);

    this.hours = String(h).padStart(2, '0');
    this.minutes = String(m).padStart(2, '0');
    this.seconds = String(s).padStart(2, '0');
  }
}
