/**
 * Tests for `<au-two-factor-enrollment>` — the presentational enrollment shared by the login and
 * the profile (design D11). Two views, switched by the `recoveryCodes` input: the QR + code form,
 * and the one-time recovery codes. The component never calls the backend; it only emits.
 *
 * `qrcode` is mocked at the module boundary: jsdom has no canvas, and what matters here is that
 * the component feeds the URI to the library and puts its data URL in the `<img>`.
 */
import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { vi } from 'vitest';

const { toDataURL } = vi.hoisted(() => ({
  toDataURL: vi.fn(async (uri: string) => `data:image/png;base64,QR(${uri})`),
}));
vi.mock('qrcode', () => ({ toDataURL, default: { toDataURL } }));

import { AuTwoFactorEnrollment } from './two-factor-enrollment.component';

const URI = 'otpauth://totp/Aurora:ana?secret=JBSWY3DPEHPK3PXP&issuer=Aurora';
const SECRET = 'JBSWY3DPEHPK3PXP';

describe('AuTwoFactorEnrollment', () => {
  let fixture: ComponentFixture<AuTwoFactorEnrollment>;

  const el = (testId: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  /** The native input behind Spartan's six slots: where a user types (or a password manager fills). */
  const otpInput = (): HTMLInputElement =>
    fixture.nativeElement.querySelector('[data-testid="code-input"] input') as HTMLInputElement;

  const type = async (value: string): Promise<void> => {
    const input = otpInput();
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  };

  beforeEach(async () => {
    toDataURL.mockClear();
    TestBed.configureTestingModule({
      imports: [
        AuTwoFactorEnrollment,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              auth: {
                twoFactor: {
                  QrAlt: 'QR code. Manual key: {{ secret }}',
                  ManualKey: 'Manual key',
                  Submit: 'Verify',
                  RecoveryCodesTitle: 'Recovery codes',
                  RecoveryCodesWarning: 'Shown only once',
                  CopyCodes: 'Copy codes',
                  Copied: 'Copied',
                  Done: 'I have saved them',
                  CodeInvalid: 'Enter the 6-digit code.',
                },
                signIn: { errors: { InvalidCode: 'Wrong code' } },
              },
            },
          },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
    });
    fixture = TestBed.createComponent(AuTwoFactorEnrollment);
    fixture.componentRef.setInput('otpauthUri', URI);
    fixture.componentRef.setInput('secret', SECRET);
    await settle();
  });

  it('renders the QR image from the URI, with the secret as its alternative text and as visible text', () => {
    expect(toDataURL).toHaveBeenCalledWith(URI, expect.anything());
    const img = el('qr-image') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(`data:image/png;base64,QR(${URI})`);
    expect(img.getAttribute('alt')).toContain(SECRET);
    expect(el('secret')?.textContent).toContain(SECRET);
  });

  it('emits codeSubmitted only when the input holds exactly six digits', async () => {
    const submitted: string[] = [];
    fixture.componentInstance.codeSubmitted.subscribe((code) => submitted.push(code));

    for (const invalid of ['12345', '12a456', '']) {
      await type(invalid);
      (el('submit') as HTMLButtonElement).click();
      await settle();
    }
    expect(submitted).toEqual([]);

    await type('123456');
    (el('submit') as HTMLButtonElement).click();
    await settle();
    expect(submitted).toEqual(['123456']);
  });

  it('renders the code as six Spartan OTP slots, digits keyboard and one-time-code autofill', () => {
    expect(fixture.nativeElement.querySelectorAll('hlm-input-otp-slot')).toHaveLength(6);
    expect(otpInput().getAttribute('inputmode')).toBe('numeric');
    expect(otpInput().getAttribute('autocomplete')).toBe('one-time-code');
  });

  it('centers the OTP input under a centered label', () => {
    const host = el('code-input') as HTMLElement;
    expect(host.parentElement?.classList.contains('justify-center')).toBe(true);
    expect(host.closest('hlm-field')?.classList.contains('items-center')).toBe(true);
  });

  it('keeps only the digits of a pasted code such as "123 456"', async () => {
    const submitted: string[] = [];
    fixture.componentInstance.codeSubmitted.subscribe((code) => submitted.push(code));
    const paste = new Event('paste', { cancelable: true });
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => '123 456' } });

    otpInput().dispatchEvent(paste);
    await settle();
    (el('submit') as HTMLButtonElement).click();
    await settle();

    expect(submitted).toEqual(['123456']);
  });

  it('renders the error input as a translated inline message', async () => {
    expect(el('error')).toBeNull();

    fixture.componentRef.setInput('error', 'auth.signIn.errors.InvalidCode');
    await settle();

    expect(el('error')?.textContent).toContain('Wrong code');
  });

  it('disables the submit control while loading', async () => {
    await type('123456');
    expect((el('submit') as HTMLButtonElement).disabled).toBe(false);

    fixture.componentRef.setInput('loading', true);
    await settle();

    expect((el('submit') as HTMLButtonElement).disabled).toBe(true);
  });

  describe('with recovery codes', () => {
    const CODES = ['AAAA-1111', 'BBBB-2222', 'CCCC-3333'];
    let writeText: ReturnType<typeof vi.fn>;

    beforeEach(async () => {
      writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      fixture.componentRef.setInput('recoveryCodes', CODES);
      await settle();
    });

    it('replaces the QR form with the codes, each one listed', () => {
      expect(el('qr-image')).toBeNull();
      expect(el('code-input')).toBeNull();
      const listed = Array.from(
        fixture.nativeElement.querySelectorAll('[data-testid="recovery-code"]'),
      ).map((li) => (li as HTMLElement).textContent?.trim());
      expect(listed).toEqual(CODES);
    });

    it('copies all the codes, one per line, to the clipboard', async () => {
      (el('copy-codes') as HTMLButtonElement).click();
      await settle();

      expect(writeText).toHaveBeenCalledWith(CODES.join('\n'));
      expect(el('copy-codes')?.textContent).toContain('Copied');
    });

    it('emits done when the user confirms having saved them', () => {
      let done = 0;
      fixture.componentInstance.done.subscribe(() => done++);

      (el('done') as HTMLButtonElement).click();

      expect(done).toBe(1);
    });
  });
});
