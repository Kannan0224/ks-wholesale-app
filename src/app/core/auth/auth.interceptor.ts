import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TimeoutError, catchError, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { isTrustedApiRequest } from '../utils/security.util';
import { TokenStore } from './token-store.service';

const API_REQUEST_TIMEOUT_MS = 30_000;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenStore = inject(TokenStore);
  const token = tokenStore.token();
  const isTrustedApi = isTrustedApiRequest(req.url, environment.apiBaseUrl);

  const outgoing =
    token && isTrustedApi
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(outgoing).pipe(
    timeout(API_REQUEST_TIMEOUT_MS),
    catchError((err: unknown) => {
      if (err instanceof TimeoutError) {
        return throwError(
          () =>
            new HttpErrorResponse({
              error: { error: 'Request timed out. Server took too long to respond — please try again.' },
              status: 504,
              statusText: 'Gateway Timeout',
              url: req.url,
            })
        );
      }

      if (err instanceof HttpErrorResponse && err.status === 429 && !err.error?.error) {
        return throwError(
          () =>
            new HttpErrorResponse({
              error: { error: 'Too many requests. Please wait a moment and try again.' },
              status: 429,
              statusText: 'Too Many Requests',
              headers: err.headers,
              url: err.url ?? req.url,
            })
        );
      }

      // Clear stale in-memory token if an authenticated API request fails with 401.
      if (
        err instanceof HttpErrorResponse &&
        err.status === 401 &&
        isTrustedApi &&
        token &&
        !req.url.includes('/auth/login') &&
        !req.url.includes('/auth/signup')
      ) {
        tokenStore.token.set(null);
      }
      return throwError(() => err);
    })
  );
};
