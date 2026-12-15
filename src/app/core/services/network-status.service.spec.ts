import { TestBed } from '@angular/core/testing';
import { NetworkStatusService } from './network-status.service';

describe('NetworkStatusService', () => {
  let service: NetworkStatusService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NetworkStatusService);
  });

  it('tracks offline and online browser transitions cleanly', () => {
    service.markOffline('/orders', '/api/v1/orders');
    expect(service.isOnline()).toBe(false);
    expect(service.lastError()?.code).toBe('offline');
    expect(service.lastError()?.retryRoute).toBe('/orders');

    service.markOnline();
    expect(service.isOnline()).toBe(true);
    expect(service.lastError()).toBeNull();
  });

  it('stores and clears structured HTTP error states', () => {
    service.recordError({
      code: '429',
      retryAfterSeconds: 24,
      requestPath: '/api/v1/products',
      retryRoute: '/shop',
    });
    expect(service.lastError()?.code).toBe('429');
    expect(service.lastError()?.retryAfterSeconds).toBe(24);

    service.clearError();
    expect(service.lastError()).toBeNull();
  });
});
