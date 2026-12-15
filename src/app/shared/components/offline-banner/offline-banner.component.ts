import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { NetworkStatusService } from '../../../core/services/network-status.service';

@Component({
  selector: 'app-offline-banner',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *ngIf="showBanner()"
      class="offline-bar"
      role="status"
      aria-live="polite">
      <div class="offline-bar-inner">
        <span class="offline-dot" aria-hidden="true"></span>
        <span class="offline-msg">
          <strong>You&apos;re offline.</strong>
          <span>Check your internet connection — cart items stay saved here.</span>
        </span>
      </div>
      <div class="offline-actions">
        <button type="button" class="offline-btn secondary" (click)="openOfflineView()">Details</button>
        <button type="button" class="offline-btn primary" (click)="retry()">Retry</button>
      </div>
    </div>
  `,
  styles: [
    `
      .offline-bar {
        position: fixed;
        left: 50%;
        bottom: max(18px, env(safe-area-inset-bottom, 18px));
        transform: translateX(-50%);
        z-index: 1200;
        width: min(680px, calc(100vw - 24px));
        background: #0f172a;
        color: #ffffff;
        border: 1px solid #334155;
        border-radius: 14px;
        padding: 11px 14px;
        box-shadow: 0 18px 40px rgba(15, 23, 42, 0.28);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-family: var(--ks-font-sans, 'Lato', sans-serif);

        @media (max-width: 600px) {
          flex-direction: column;
          align-items: stretch;
          gap: 10px;
          bottom: max(76px, env(safe-area-inset-bottom, 16px));
        }
      }

      .offline-bar-inner {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .offline-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #f59e0b;
        flex-shrink: 0;
      }

      .offline-msg {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 6px;
        font-size: 13px;
        line-height: 1.4;
        color: #cbd5e1;

        strong {
          color: #ffffff;
          font-weight: 800;
        }
      }

      .offline-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .offline-btn {
        min-height: 34px;
        padding: 0 12px;
        border-radius: 9px;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;

        &.primary {
          border: none;
          background: #1a6df4;
          color: #ffffff;

          &:hover {
            background: #1559cc;
          }
        }

        &.secondary {
          border: 1px solid #475569;
          background: transparent;
          color: #e2e8f0;

          &:hover {
            background: #1e293b;
          }
        }
      }
    `,
  ],
})
export class OfflineBannerComponent implements OnDestroy {
  private readonly network = inject(NetworkStatusService);
  private readonly router = inject(Router);
  private readonly currentUrl = signal<string>(this.router.url || '');
  private readonly sub: Subscription;

  readonly showBanner = computed(() => !this.network.isOnline() && !this.currentUrl().startsWith('/offline'));

  constructor() {
    this.sub = this.router.events
      .pipe(filter((ev): ev is NavigationEnd => ev instanceof NavigationEnd))
      .subscribe((ev) => {
        this.currentUrl.set(ev.urlAfterRedirects || ev.url);
      });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  retry(): void {
    if (this.network.checkBrowserOnline()) {
      const current = this.router.url || '/shop';
      void this.router.navigateByUrl(current);
    }
  }

  openOfflineView(): void {
    this.network.markOffline(this.router.url || '/shop');
    void this.router.navigate(['/offline']);
  }
}
