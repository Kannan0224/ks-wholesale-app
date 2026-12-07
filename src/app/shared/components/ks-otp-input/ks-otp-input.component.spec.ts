import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KsOtpInputComponent } from './ks-otp-input.component';

@Component({
  standalone: true,
  imports: [KsOtpInputComponent],
  template: `
    <app-ks-otp-input
      [prefillValue]="otpValue()"
      (otpChange)="otpValue.set($event)"
      (otpComplete)="completedOtp.set($event)">
    </app-ks-otp-input>
  `,
})
class OtpPrefillHostComponent {
  otpValue = signal('123456');
  completedOtp = signal('');
}

describe('KsOtpInputComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OtpPrefillHostComponent, KsOtpInputComponent],
    }).compileComponents();
  });

  it('prefills all 6 input elements on mount without auto-submitting', () => {
    const fixture = TestBed.createComponent(OtpPrefillHostComponent);
    fixture.detectChanges();

    const inputs = Array.from(
      fixture.nativeElement.querySelectorAll('input')
    ) as HTMLInputElement[];

    expect(inputs.length).toBe(6);
    expect(inputs.map((el) => el.value)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(fixture.componentInstance.completedOtp()).toBe('');
  });

  it('updates existing input elements cleanly when prefillValue changes', () => {
    const fixture = TestBed.createComponent(OtpPrefillHostComponent);
    fixture.detectChanges();

    const initialInputs = Array.from(
      fixture.nativeElement.querySelectorAll('input')
    ) as HTMLInputElement[];

    fixture.componentInstance.otpValue.set('999999');
    fixture.detectChanges();

    const updatedInputs = Array.from(
      fixture.nativeElement.querySelectorAll('input')
    ) as HTMLInputElement[];

    expect(updatedInputs[0]).toBe(initialInputs[0]);
    expect(updatedInputs.map((el) => el.value)).toEqual(['9', '9', '9', '9', '9', '9']);
  });

  it('spreads multi-digit OTP autofill into all boxes and emits otpComplete', () => {
    const fixture = TestBed.createComponent(OtpPrefillHostComponent);
    fixture.componentInstance.otpValue.set('');
    fixture.detectChanges();

    const inputs = Array.from(
      fixture.nativeElement.querySelectorAll('input')
    ) as HTMLInputElement[];

    inputs[0].value = '482910';
    inputs[0].dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(inputs.map((el) => el.value)).toEqual(['4', '8', '2', '9', '1', '0']);
    expect(fixture.componentInstance.otpValue()).toBe('482910');
    expect(fixture.componentInstance.completedOtp()).toBe('482910');
  });

  it('does not shift trailing digits left when clearing a middle box', () => {
    const fixture = TestBed.createComponent(OtpPrefillHostComponent);
    fixture.detectChanges();

    const inputs = Array.from(
      fixture.nativeElement.querySelectorAll('input')
    ) as HTMLInputElement[];

    inputs[2].value = '';
    inputs[2].dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(inputs.map((el) => el.value)).toEqual(['1', '2', '', '4', '5', '6']);
    expect(fixture.componentInstance.otpValue()).toBe('12456');
  });
});
