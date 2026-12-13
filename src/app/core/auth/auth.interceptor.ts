import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { isTrustedApiRequest } from '../utils/security.util';
import { TokenStore } from './token-store.service';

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
    catchError((err: unknown) => {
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
