import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NetworkStatusService } from '../services/network-status.service';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url || '/shop' },
  });
};

export const noAuthGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree([auth.isAdmin() ? '/admin/dashboard' : '/shop']);
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const network = inject(NetworkStatusService);
  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/auth/login'], {
      queryParams: { returnUrl: state.url || '/admin/dashboard' },
    });
  }
  if (!auth.isAdmin()) {
    network.recordError({
      code: '403',
      requestPath: state.url,
      retryRoute: state.url || '/admin/dashboard',
    });
    return router.createUrlTree(['/error', '403']);
  }
  return true;
};
