import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AuthModalService {
  readonly isOpen = signal<boolean>(false);
  readonly initialMode = signal<'login' | 'signup'>('login');
  readonly contextMessage = signal<string>(
    'Sign in or create an account in 1 step to continue your purchase.'
  );

  private pendingCallback: (() => void) | null = null;

  open(options?: {
    mode?: 'login' | 'signup';
    message?: string;
    onSuccess?: () => void;
  }): void {
    this.initialMode.set(options?.mode ?? 'login');
    this.contextMessage.set(
      options?.message ?? 'Sign in or create an account in 1 step to continue your purchase.'
    );
    this.pendingCallback = options?.onSuccess ?? null;
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
    this.pendingCallback = null;
  }

  completeSuccess(): void {
    const cb = this.pendingCallback;
    this.isOpen.set(false);
    this.pendingCallback = null;
    if (cb) {
      cb();
    }
  }
}
