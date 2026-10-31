/**
 * Specs for the two-factor section of the profile dialog (capability `frontend-account-profile`,
 * requirement "The profile dialog has a two-factor section").
 *
 * Drives the real block, the real shared enrollment component and the real fetchers; only the
 * edges are fake: Apollo, `qrcode` (jsdom has no canvas) and the toast. A server refusal reaches
 * the user through the Apollo error link's toast (`iam.error.*`), so here it is a thrown
 * observable and the assertion is that the block keeps its state and stays usable.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AuTwoFactorEnrollment } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';

vi.mock('qrcode', () => ({ toDataURL: vi.fn(async () => 'data:image/png;base64,QR') }));

import {
  activateTwoFactorMeAccountMutation,
  disableTwoFactorMeAccountMutation,
  enrollTwoFactorMeAccountMutation,
  regenerateTwoFactorRecoveryCodesMeAccountMutation,
} from '../data-access';
import { AccountProfileTwoFactor } from './account-profile-two-factor.component';

class NoopResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver;

interface Status {
  isAvailable: boolean;
  isRequired: boolean;
  isEnabled: boolean;
  remainingRecoveryCodes: number;
}
const status = (overrides: Partial<Status> = {}): Status => ({
  isAvailable: true,
  isRequired: false,
  isEnabled: false,
  remainingRecoveryCodes: 0,
  ...overrides,
});
const answer = (iamMeTwoFactorAccount: Status) => of({ data: { iamMeTwoFactorAccount } });

const CODES = ['AAAA-1111', 'BBBB-2222'];

describe('AccountProfileTwoFactor', () => {
  let fixture: ComponentFixture<AccountProfileTwoFactor>;
  let query: ReturnType<typeof vi.fn>;
  let mutate: ReturnType<typeof vi.fn>;
  let toastSuccess: ReturnType<typeof vi.spyOn>;

  const el = (testId: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  const click = async (testId: string): Promise<void> => {
    (el(testId) as HTMLButtonElement).click();
    await settle();
  };
  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const enrollment = () => fixture.debugElement.query(By.directive(AuTwoFactorEnrollment));
  const type = async (value: string): Promise<void> => {
    // TOTP: the native input behind the OTP slots; recovery code: the plain text input itself.
    const host = el('prompt-input') as HTMLElement;
    const input = (
      host.localName === 'input' ? host : host.querySelector('input')
    ) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  };
  const sentWith = (mutation: unknown) =>
    mutate.mock.calls.filter(([options]) => options.mutation === mutation).map(([o]) => o);

  /**
   * Starts the block with the status the dialog hands in (the first one); the following ones are
   * what the server answers, in order, when the block re-reads it (the last one repeats).
   */
  async function open(
    statuses: Status[],
    answers: Record<string, Observable<unknown>> = {},
  ): Promise<void> {
    const rereads = statuses.slice(1);
    let call = 0;
    query = vi.fn(() => answer(rereads[Math.min(call++, rereads.length - 1)]));
    const responses: Record<string, Observable<unknown>> = {
      IamEnrollTwoFactorMeAccount: of({
        data: {
          iamEnrollTwoFactorMeAccount: { otpauthUri: 'otpauth://totp/x?secret=SEC', secret: 'SEC' },
        },
      }),
      IamActivateTwoFactorMeAccount: of({
        data: { iamActivateTwoFactorMeAccount: { recoveryCodes: CODES } },
      }),
      IamRegenerateTwoFactorRecoveryCodesMeAccount: of({
        data: { iamRegenerateTwoFactorRecoveryCodesMeAccount: { recoveryCodes: CODES } },
      }),
      IamDisableTwoFactorMeAccount: of({ data: { iamDisableTwoFactorMeAccount: true } }),
      ...answers,
    };
    mutate = vi.fn(({ mutation }) => responses[operationName(mutation)]);

    TestBed.configureTestingModule({
      imports: [
        AccountProfileTwoFactor,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [{ provide: Apollo, useValue: { query, mutate } }],
    });
    fixture = TestBed.createComponent(AccountProfileTwoFactor);
    fixture.componentRef.setInput('status', statuses[0]);
    await settle();
  }

  beforeEach(() => {
    toastSuccess = vi.spyOn(toast, 'success').mockImplementation(() => undefined as never);
  });
  afterEach(() => toastSuccess.mockRestore());

  it('renders nothing when the backend reports the capability as unavailable', async () => {
    await open([status({ isAvailable: false })]);

    expect(el('two-factor')).toBeNull();
  });

  it('offers only "Activate" while 2FA is inactive', async () => {
    await open([status()]);

    expect(el('activate')).not.toBeNull();
    expect(el('regenerate')).toBeNull();
    expect(el('deactivate')).toBeNull();
  });

  it('activates: enrollment, code, recovery codes shown once, then active with the refreshed count', async () => {
    await open([status(), status({ isEnabled: true, remainingRecoveryCodes: 10 })]);

    await click('activate');
    expect(sentWith(enrollTwoFactorMeAccountMutation)).toHaveLength(1);
    expect(enrollment().componentInstance.secret()).toBe('SEC');

    enrollment().triggerEventHandler('codeSubmitted', '123456');
    await settle();
    expect(sentWith(activateTwoFactorMeAccountMutation)[0].variables).toEqual({ code: '123456' });
    expect(enrollment().componentInstance.recoveryCodes()).toEqual(CODES);

    enrollment().triggerEventHandler('done');
    await settle();
    expect(enrollment()).toBeNull();
    expect(el('remaining-codes')?.textContent?.trim()).toBe('10');
    expect(el('regenerate')).not.toBeNull();
  });

  it('a wrong activation code keeps the QR and the block usable', async () => {
    await open([status()], {
      IamActivateTwoFactorMeAccount: throwError(() => new Error('iam.error.invalidTwoFactorCode')),
    });
    await click('activate');

    enrollment().triggerEventHandler('codeSubmitted', '000000');
    await settle();

    expect(enrollment()).not.toBeNull();
    expect(enrollment().componentInstance.recoveryCodes()).toBeNull();
    expect(enrollment().componentInstance.loading()).toBe(false);
  });

  it('cancelling the enrollment sends no activation and returns to "Activate"', async () => {
    await open([status()]);
    await click('activate');

    await click('cancel-enrollment');

    expect(sentWith(activateTwoFactorMeAccountMutation)).toHaveLength(0);
    expect(enrollment()).toBeNull();
    expect(el('activate')).not.toBeNull();
  });

  it('regenerates the recovery codes with a TOTP code and shows the new ones once', async () => {
    await open([
      status({ isEnabled: true, remainingRecoveryCodes: 3 }),
      status({ isEnabled: true, remainingRecoveryCodes: 10 }),
    ]);

    await click('regenerate');
    await type('654321');
    await click('prompt-submit');

    expect(sentWith(regenerateTwoFactorRecoveryCodesMeAccountMutation)[0].variables).toEqual({
      code: '654321',
    });
    expect(enrollment().componentInstance.recoveryCodes()).toEqual(CODES);

    enrollment().triggerEventHandler('done');
    await settle();
    expect(el('remaining-codes')?.textContent?.trim()).toBe('10');
  });

  it('asks for the TOTP code in six OTP slots and for a recovery code in a plain input', async () => {
    await open([status({ isEnabled: true, remainingRecoveryCodes: 3 }), status()]);

    await click('deactivate');
    expect(fixture.nativeElement.querySelectorAll('hlm-input-otp-slot')).toHaveLength(6);
    expect(fixture.nativeElement.querySelector('hlm-input-otp').parentElement.classList).toContain(
      'justify-center',
    );

    await click('prompt-toggle');
    expect(fixture.nativeElement.querySelectorAll('hlm-input-otp-slot')).toHaveLength(0);
    expect((el('prompt-input') as HTMLElement).localName).toBe('input');
  });

  it('does not send the prompt with an incomplete code', async () => {
    await open([status({ isEnabled: true, remainingRecoveryCodes: 3 })]);
    await click('regenerate');

    await type('123');

    expect((el('prompt-submit') as HTMLButtonElement).disabled).toBe(true);
    expect(sentWith(regenerateTwoFactorRecoveryCodesMeAccountMutation)).toHaveLength(0);
  });

  it('does not offer "Deactivate" under the forced policy', async () => {
    await open([status({ isEnabled: true, isRequired: true, remainingRecoveryCodes: 10 })]);

    expect(el('remaining-codes')).not.toBeNull();
    expect(el('regenerate')).not.toBeNull();
    expect(el('deactivate')).toBeNull();
  });

  it('deactivates with a TOTP code when the policy is off, then shows 2FA as inactive', async () => {
    await open([status({ isEnabled: true, remainingRecoveryCodes: 10 }), status()]);

    await click('deactivate');
    await type('123456');
    await click('prompt-submit');

    expect(sentWith(disableTwoFactorMeAccountMutation)[0].variables).toEqual({ code: '123456' });
    expect(el('activate')).not.toBeNull();
    expect(el('deactivate')).toBeNull();
  });

  it('deactivates with a recovery code when the user switches the proof', async () => {
    await open([status({ isEnabled: true, remainingRecoveryCodes: 10 }), status()]);

    await click('deactivate');
    await click('prompt-toggle');
    await type('AAAA-BBBB');
    await click('prompt-submit');

    expect(sentWith(disableTwoFactorMeAccountMutation)[0].variables).toEqual({
      recoveryCode: 'AAAA-BBBB',
    });
  });

  it('a refused deactivation keeps the block active and the prompt open', async () => {
    await open([status({ isEnabled: true, remainingRecoveryCodes: 10 })], {
      IamDisableTwoFactorMeAccount: throwError(() => new Error('iam.error.invalidTwoFactorCode')),
    });
    await click('deactivate');
    await type('000000');

    await click('prompt-submit');

    expect(el('prompt-input')).not.toBeNull();
    expect((el('prompt-submit') as HTMLButtonElement).disabled).toBe(false);
    expect(query).not.toHaveBeenCalled();

    await click('cancel-prompt');
    expect(el('remaining-codes')?.textContent?.trim()).toBe('10');
    expect(el('activate')).toBeNull();
  });
});

/** Operation name of a GraphQL document: how `open` matches an override to a mutation. */
function operationName(document: unknown): string {
  const definition = (document as { definitions: { name?: { value: string } }[] }).definitions[0];
  return definition.name?.value ?? '';
}
