import { isPlatformBrowser } from '@angular/common';
import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TimeoutError, catchError, switchMap, tap, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ErrorPageCode, NetworkStatusService, SKIP_GLOBAL_ERROR_PAGE } from '../services/network-status.service';
import { isTrustedApiRequest } from '../utils/security.util';
import { AuthService } from './auth.service';

const API_REQUEST_TIMEOUT_MS = 30_000;
const REFRESH_RETRIED = new HttpContextToken<boolean>(() => false);

function shouldSkipRefresh(url: string): boolean {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/login-password') ||
    url.includes('/auth/signup') ||
    url.includes('/auth/reset-password') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/session') ||
    url.includes('/auth/logout')
  );
}

function parseRetryAfterSeconds(raw: string | null): number | undefined {
  if (!raw) {
    return undefined;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return undefined;
  }
  return Math.min(parsed, 600);
}

function toFiveXXCode(status: number): ErrorPageCode {
  if (status === 502) return '502';
  if (status === 503) return '503';
  if (status === 504) return '504';
  return '500';
}

function safeRetryRoute(router: Router): string {
  const url = router.url || '/shop';
  return url.startsWith('/error') || url.startsWith('/offline') ? '/shop' : url;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const network = inject(NetworkStatusService);
  const router = inject(Router);
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const isTrustedApi = isTrustedApiRequest(req.url, environment.apiBaseUrl);

  const outgoing = isTrustedApi
    ? req.clone({
        withCredentials: true,
        setHeaders: {
          'X-Requested-With': 'XMLHttpRequest',
        },
      })
    : req;

  return next(outgoing).pipe(
    timeout(API_REQUEST_TIMEOUT_MS),
    tap((event) => {
      if (isBrowser && event instanceof HttpResponse && !network.isOnline()) {
        network.markOnline();
      }
    }),
    catchError((err: unknown) => {
      const skipGlobalPage = req.context.get(SKIP_GLOBAL_ERROR_PAGE);

      if (err instanceof TimeoutError) {
        const timeoutErr = new HttpErrorResponse({
          error: { error: 'Request timed out. Server took too long to respond — please try again.' },
          status: 504,
          statusText: 'Gateway Timeout',
          url: req.url,
        });
        if (isBrowser && req.method === 'GET' && !skipGlobalPage && !req.url.includes('/auth/')) {
          network.recordError({
            code: '504',
            message: 'The request took too long to complete. Please try again — your order data is safe.',
            requestPath: req.url,
            retryRoute: safeRetryRoute(router),
          });
          void router.navigate(['/error', '504']);
        }
        return throwError(() => timeoutErr);
      }

      if (err instanceof HttpErrorResponse) {
        if (err.status === 0) {
          if (isBrowser) {
            network.markOffline(safeRetryRoute(router), req.url);
            if (req.method === 'GET' && !skipGlobalPage && navigator.onLine === false) {
              void router.navigate(['/offline']);
            }
          }
          return throwError(
            () =>
              new HttpErrorResponse({
                error: { error: 'No internet connection. Please check your network and try again.' },
                status: 0,
                statusText: 'Unknown Error',
                url: req.url,
              })
          );
        }

        if (
          err.status === 401 &&
          isTrustedApi &&
          !shouldSkipRefresh(req.url) &&
          !req.context.get(REFRESH_RETRIED)
        ) {
          return authService.refreshSession().pipe(
            switchMap(() => {
              const retried = outgoing.clone({
                context: outgoing.context.set(REFRESH_RETRIED, true),
              });
              return next(retried).pipe(timeout(API_REQUEST_TIMEOUT_MS));
            }),
            catchError(() => throwError(() => err))
          );
        }

        if (err.status === 403 && isBrowser && req.method === 'GET' && !skipGlobalPage && !req.url.includes('/auth/')) {
          network.recordError({
            code: '403',
            requestPath: req.url,
            retryRoute: safeRetryRoute(router),
          });
          void router.navigate(['/error', '403']);
        }

        if (err.status === 429) {
          const retryAfterSeconds = parseRetryAfterSeconds(err.headers?.get('Retry-After'));
          const friendly = new HttpErrorResponse({
            error: {
              error:
                err.error?.error ||
                (retryAfterSeconds
                  ? `Too many requests. Please wait ${retryAfterSeconds}s and try again.`
                  : 'Too many requests. Please wait a moment and try again.'),
            },
            status: 429,
            statusText: 'Too Many Requests',
            headers: err.headers,
            url: err.url ?? req.url,
          });
          if (isBrowser && req.method === 'GET' && !skipGlobalPage) {
            network.recordError({
              code: '429',
              retryAfterSeconds,
              requestPath: req.url,
              retryRoute: safeRetryRoute(router),
            });
            void router.navigate(['/error', '429'], retryAfterSeconds ? { queryParams: { retryAfter: retryAfterSeconds } } : undefined);
          }
          return throwError(() => friendly);
        }

        if (err.status >= 500 && err.status <= 504) {
          const code = toFiveXXCode(err.status);
          if (isBrowser && req.method === 'GET' && !skipGlobalPage && !req.url.includes('/auth/')) {
            network.recordError({
              code,
              requestPath: req.url,
              retryRoute: safeRetryRoute(router),
            });
            void router.navigate(['/error', code]);
          }
        }
      }

      return throwError(() => err);
    })
  );
};
