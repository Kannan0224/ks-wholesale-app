import { HttpContextToken } from '@angular/common/http';
import { Injectable, NgZone, OnDestroy, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export const SKIP_GLOBAL_ERROR_PAGE = new HttpContextToken<boolean>(() => false);

export type ErrorPageCode = 'offline' | '403' | '404' | '429' | '500' | '502' | '503' | '504';

export interface AppErrorState {
  code: ErrorPageCode;
  message?: string;
  requestPath?: string;
  retryRoute?: string;
  retryAfterSeconds?: number;
}

@Injectable({ providedIn: 'root' })
export class NetworkStatusService implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly zone = inject(NgZone);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly isOnline = signal<boolean>(this.readNavigatorOnline());
  readonly lastError = signal<AppErrorState | null>(null);

  private readonly onOnline = (): void => {
    this.zone.run(() => {
      this.isOnline.set(true);
      if (this.lastError()?.code === 'offline') {
        this.lastError.set(null);
      }
    });
  };

  private readonly onOffline = (): void => {
    this.zone.run(() => {
      this.isOnline.set(false);
    });
  };

  constructor() {
    if (this.isBrowser) {
      window.addEventListener('online', this.onOnline, { passive: true });
      window.addEventListener('offline', this.onOffline, { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (this.isBrowser) {
      window.removeEventListener('online', this.onOnline);
      window.removeEventListener('offline', this.onOffline);
    }
  }

  markOffline(retryRoute?: string, requestPath?: string): void {
    this.isOnline.set(false);
    this.lastError.set({
      code: 'offline',
      message: 'Check your Wi-Fi or mobile data. Your cart items remain safely saved on this device.',
      requestPath,
      retryRoute,
    });
  }

  markOnline(): void {
    this.isOnline.set(true);
    if (this.lastError()?.code === 'offline') {
      this.lastError.set(null);
    }
  }

  recordError(state: AppErrorState): void {
    this.lastError.set(state);
  }

  clearError(): void {
    this.lastError.set(null);
  }

  checkBrowserOnline(): boolean {
    const online = this.readNavigatorOnline();
    this.isOnline.set(online);
    if (online && this.lastError()?.code === 'offline') {
      this.lastError.set(null);
    }
    return online;
  }

  private readNavigatorOnline(): boolean {
    if (!this.isBrowser || typeof navigator === 'undefined') {
      return true;
    }
    return navigator.onLine !== false;
  }
}
