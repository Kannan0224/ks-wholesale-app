import { CommonModule, Location } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { ErrorPageCode, NetworkStatusService } from '../../../../core/services/network-status.service';
import { sanitizeReturnUrl } from '../../../../core/utils/security.util';
import {
  ErrorIllustrationComponent,
  ErrorIllustrationVariant,
} from '../../../../shared/components/error-illustration/error-illustration.component';
import { JivenaMarkComponent } from '../../../../shared/components/jivena-mark/jivena-mark.component';

interface ErrorViewConfig {
  variant: ErrorIllustrationVariant;
  pillText: string;
  pillTone: 'info' | 'warn' | 'err' | 'indigo';
  heading: string;
  description: string;
  primaryLabel: string;
  secondaryLabel: string;
  footerText: string;
}

const VALID_ERROR_CODES = new Set<ErrorPageCode>(['offline', '403', '404', '429', '500', '502', '503', '504']);

const ERROR_CONFIG_MAP: Record<ErrorPageCode, ErrorViewConfig> = {
  offline: {
    variant: 'offline',
    pillText: 'OFFLINE',
    pillTone: 'warn',
    heading: 'No internet connection',
    description: 'Check your Wi-Fi or mobile data. Your cart items remain safely saved on this device.',
    primaryLabel: 'Retry Connection',
    secondaryLabel: 'Continue Offline View',
    footerText: 'Auto-reconnects when network returns',
  },
  '403': {
    variant: '403',
    pillText: '403 FORBIDDEN',
    pillTone: 'indigo',
    heading: 'Access restricted',
    description:
      'This area requires administrator permissions. Switch to an authorized account or return to the store.',
    primaryLabel: 'Return to Jivena Store',
    secondaryLabel: 'Switch Account',
    footerText: 'Role Check • Customer vs Admin',
  },
  '404': {
    variant: '404',
    pillText: 'ERROR 404',
    pillTone: 'info',
    heading: 'Page not found',
    description: "This page or product link isn't available or may have moved. Browse active items instead.",
    primaryLabel: 'Browse Jivena Store',
    secondaryLabel: 'Go Back',
    footerText: '4xx Client & Link State',
  },
  '429': {
    variant: '429',
    pillText: '429 RATE LIMIT',
    pillTone: 'warn',
    heading: 'Too many requests',
    description: "You've made several requests in a short window. Please wait for the cooldown timer.",
    primaryLabel: 'Retry Now',
    secondaryLabel: 'Browse Store',
    footerText: 'Respects API Retry-After header',
  },
  '500': {
    variant: '5xx',
    pillText: 'ERROR 500',
    pillTone: 'err',
    heading: 'Service temporarily busy',
    description: 'Our servers hit an unexpected issue. Please retry shortly — nothing was charged.',
    primaryLabel: 'Try Again',
    secondaryLabel: 'Return to Store Home',
    footerText: '5xx Server & Gateway States',
  },
  '502': {
    variant: '5xx',
    pillText: 'ERROR 502',
    pillTone: 'err',
    heading: 'Service temporarily busy',
    description: 'Our servers are waking up or briefly unreachable. Please retry in a few seconds.',
    primaryLabel: 'Try Again',
    secondaryLabel: 'Return to Store Home',
    footerText: '5xx Server & Gateway States',
  },
  '503': {
    variant: '5xx',
    pillText: 'ERROR 503',
    pillTone: 'err',
    heading: 'Service temporarily unavailable',
    description: 'Our servers are taking a moment to respond. Please retry shortly — nothing was charged.',
    primaryLabel: 'Try Again',
    secondaryLabel: 'Return to Store Home',
    footerText: '5xx Server & Gateway States',
  },
  '504': {
    variant: '5xx',
    pillText: 'ERROR 504',
    pillTone: 'err',
    heading: 'Server response timed out',
    description: 'The request took too long to complete. Please try again — your order data is safe.',
    primaryLabel: 'Try Again',
    secondaryLabel: 'Return to Store Home',
    footerText: '5xx Server & Gateway States',
  },
};

@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [CommonModule, ErrorIllustrationComponent, JivenaMarkComponent],
  templateUrl: './error-page.component.html',
  styleUrl: './error-page.component.scss',
})
export class ErrorPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly auth = inject(AuthService);
  private readonly network = inject(NetworkStatusService);

  readonly code = signal<ErrorPageCode>('404');
  readonly remainingSeconds = signal<number>(0);

  private routeSub?: Subscription;
  private countdownTimer?: ReturnType<typeof setInterval>;

  readonly viewConfig = computed<ErrorViewConfig>(() => {
    const activeCode = this.code();
    const base = ERROR_CONFIG_MAP[activeCode];
    const lastErr = this.network.lastError();
    if (lastErr && lastErr.code === activeCode && lastErr.message) {
      return { ...base, description: lastErr.message };
    }
    return base;
  });

  readonly formattedCountdown = computed(() => {
    const secs = Math.max(0, this.remainingSeconds());
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    const mm = mins.toString().padStart(2, '0');
    const ss = rem.toString().padStart(2, '0');
    return `${mm}:${ss}s`;
  });

  constructor() {
    effect(() => {
      if (this.code() === 'offline' && this.network.isOnline()) {
        const target = sanitizeReturnUrl(this.network.lastError()?.retryRoute, '/shop');
        this.network.clearError();
        void this.router.navigateByUrl(target);
      }
    });
  }

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const dataCode = this.route.snapshot.data['code'] as string | undefined;
      const rawCode = (params.get('code') || dataCode || '404').toLowerCase() as ErrorPageCode;
      const resolved: ErrorPageCode = VALID_ERROR_CODES.has(rawCode) ? rawCode : '404';
      this.code.set(resolved);

      if (resolved === '429') {
        const qpSec = Number.parseInt(this.route.snapshot.queryParamMap.get('retryAfter') || '', 10);
        const stateSec = this.network.lastError()?.retryAfterSeconds ?? 0;
        const initial = Number.isFinite(qpSec) && qpSec > 0 ? qpSec : stateSec > 0 ? stateSec : 30;
        this.startCountdown(initial);
      } else {
        this.stopCountdown();
      }
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.stopCountdown();
  }

  onPrimaryAction(): void {
    const activeCode = this.code();
    const retryTarget = sanitizeReturnUrl(this.network.lastError()?.retryRoute, '/shop');

    if (activeCode === 'offline') {
      if (this.network.checkBrowserOnline()) {
        this.network.clearError();
        void this.router.navigateByUrl(retryTarget);
      }
      return;
    }

    if (activeCode === '429') {
      if (this.remainingSeconds() > 0) {
        return;
      }
      this.network.clearError();
      void this.router.navigateByUrl(retryTarget);
      return;
    }

    if (activeCode === '403' || activeCode === '404') {
      this.network.clearError();
      void this.router.navigate(['/shop']);
      return;
    }

    // 5xx retry
    this.network.clearError();
    void this.router.navigateByUrl(retryTarget);
  }

  onSecondaryAction(): void {
    const activeCode = this.code();

    if (activeCode === '403') {
      const target = sanitizeReturnUrl(this.network.lastError()?.retryRoute, '/admin/dashboard');
      this.network.clearError();
      if (this.auth.isAuthenticated()) {
        this.auth.logout('/auth/login', { returnUrl: target });
      } else {
        void this.router.navigate(['/auth/login'], { queryParams: { returnUrl: target } });
      }
      return;
    }

    if (activeCode === '404') {
      this.network.clearError();
      this.location.back();
      return;
    }

    this.network.clearError();
    void this.router.navigate(['/shop']);
  }

  private startCountdown(seconds: number): void {
    this.stopCountdown();
    this.remainingSeconds.set(Math.max(1, Math.min(seconds, 600)));
    this.countdownTimer = setInterval(() => {
      const next = this.remainingSeconds() - 1;
      if (next <= 0) {
        this.remainingSeconds.set(0);
        this.stopCountdown();
      } else {
        this.remainingSeconds.set(next);
      }
    }, 1000);
  }

  private stopCountdown(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = undefined;
    }
  }
}
