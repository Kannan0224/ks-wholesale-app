import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { NetworkStatusService } from '../../../../core/services/network-status.service';
import { ErrorPageComponent } from './error-page.component';

describe('ErrorPageComponent', () => {
  let paramSubject: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let network: NetworkStatusService;

  function createComponent(code: string, retryAfter?: number): ComponentFixture<ErrorPageComponent> {
    paramSubject = new BehaviorSubject(convertToParamMap({ code }));
    TestBed.configureTestingModule({
      imports: [ErrorPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramSubject.asObservable(),
            snapshot: {
              data: { code },
              queryParamMap: convertToParamMap(retryAfter ? { retryAfter: String(retryAfter) } : {}),
            },
          },
        },
      ],
    });
    network = TestBed.inject(NetworkStatusService);
    if (retryAfter) {
      network.recordError({ code: '429', retryAfterSeconds: retryAfter, retryRoute: '/shop' });
    }
    const fixture = TestBed.createComponent(ErrorPageComponent);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders Variation A 403 Access Restricted view', () => {
    const fixture = createComponent('403');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.status-pill')?.textContent?.trim()).toBe('403 FORBIDDEN');
    expect(el.querySelector('.error-title')?.textContent?.trim()).toBe('Access restricted');
    expect(el.querySelector('.btn-secondary')?.textContent?.trim()).toContain('Switch Account');
  });

  it('renders Variation A 429 Too Many Requests countdown', () => {
    const fixture = createComponent('429', 24);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.status-pill')?.textContent?.trim()).toBe('429 RATE LIMIT');
    expect(el.querySelector('.countdown-pill')?.textContent).toContain('00:24s');
    const primary = el.querySelector<HTMLButtonElement>('.btn-primary');
    expect(primary?.disabled).toBe(true);
    expect(primary?.textContent).toContain('Retry in 24s');
  });

  it('renders Variation A 503 Server Unavailable state', () => {
    const fixture = createComponent('503');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.status-pill')?.textContent?.trim()).toBe('ERROR 503');
    expect(el.querySelector('.error-title')?.textContent?.trim()).toBe('Service temporarily unavailable');
  });
});
