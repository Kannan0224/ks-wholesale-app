import { Injectable, signal } from '@angular/core';

/**
 * In-memory JWT token holder (no localStorage usage).
 */
@Injectable({ providedIn: 'root' })
export class TokenStore {
  readonly token = signal<string | null>(null);
}
