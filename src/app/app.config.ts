import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideClientHydration } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';

import { routes } from './app.routes';
import { KsWholesalePreset } from './core/theme/ks-wholesale.preset';
import { DataService } from './core/services/data.service';
import { MockDataService } from './core/services/mock-data.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideClientHydration(),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: KsWholesalePreset,
        options: {
          darkModeSelector: false
        }
      },
      ripple: true
    }),
    {
      provide: DataService,
      useExisting: MockDataService
    }
  ]
};
