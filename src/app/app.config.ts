import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { providePrimeNG } from 'primeng/config';

import { routes } from './app.routes';
import { KsWholesalePreset } from './core/theme/ks-wholesale.preset';
import { authInterceptor } from './core/auth/auth.interceptor';
import { DataService } from './core/services/data.service';
import { ApiDataService } from './core/services/api-data.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    providePrimeNG({
      theme: {
        preset: KsWholesalePreset,
        options: {
          darkModeSelector: false,
        },
      },
      ripple: true,
    }),
    {
      provide: DataService,
      useExisting: ApiDataService,
    },
  ],
};
