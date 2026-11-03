/**
 * Specs for the account profile dialog (capability `frontend-account-profile`).
 *
 * Drives the real dialog, its two sections, the real derive/fetcher code and the real image cropper
 * wrapper; only the edges are fake: Apollo (`mutate`), the cropperjs engine, the dialog reference,
 * the session surface, the router and the toast. Assertions read what was SENT to Apollo and what
 * the dialog did next, so each one fails if the corresponding behaviour is removed.
 */
import { DIALOG_DATA } from '@angular/cdk/dialog';
import '@angular/compiler';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { CurrentAccountService, IMAGE_CROPPER_ENGINE, LangService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAvatar } from '@spartan-ng/helm/avatar';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import {
  ACCOUNT_PROFILE_DESCRIPTION_ID,
  changePasswordMeAccountMutation,
  updateMeAccountMutation,
} from '../data-access';
import { AccountProfileAccountSection } from './account-profile-account.component';
import { AccountProfileDialog } from './account-profile-dialog.component';

// jsdom has no ResizeObserver; Spartan's field/input-group primitives read one while rendering.
class NoopResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver;

const ACCOUNT = {
  id: 'acc-1',
  email: 'ana@example.com',
  username: 'ana',
  user: { id: 'u1', name: 'Ana', surname: 'López', mobile: '600123123', langId: 'lang-es' },
};
const PHOTO = 'data:image/webp;base64,UklGRg==';
const WEBP_BLOB = () =>
  new Blob([new Uint8Array([0x52, 0x49, 0x46, 0x46])], { type: 'image/webp' });

interface TwoFactorStatusFixture {
  isAvailable: boolean;
  isRequired: boolean;
  isEnabled: boolean;
  remainingRecoveryCodes: number;
}

interface Harness {
  fixture: ComponentFixture<AccountProfileDialog>;
  apollo: { mutate: ReturnType<typeof vi.fn>; query: ReturnType<typeof vi.fn> };
  dialogRef: { close: ReturnType<typeof vi.fn> };
  account: { load: ReturnType<typeof vi.fn>; avatarSrc: ReturnType<typeof signal<string | null>> };
  navigate: ReturnType<typeof vi.spyOn>;
  engine: { load: ReturnType<typeof vi.fn>; export: ReturnType<typeof vi.fn> };
}

async function open(
  options: {
    account?: unknown;
    avatarSrc?: string | null;
    mutate?: unknown;
    twoFactor?: Partial<TwoFactorStatusFixture>;
  } = {},
): Promise<Harness> {
  const apollo = {
    mutate: vi
      .fn()
      .mockReturnValue(options.mutate ?? of({ data: { iamUpdateMeAccount: ACCOUNT } })),
    // The Security section reads the two-factor status when it mounts; unavailable by default.
    query: vi.fn().mockReturnValue(
      of({
        data: {
          iamMeTwoFactorAccount: {
            isAvailable: false,
            isRequired: false,
            isEnabled: false,
            remainingRecoveryCodes: 0,
            ...options.twoFactor,
          },
        },
      }),
    ),
  };
  // `registerDescription`/`unregisterDescription`: the title and description directives of the
  // dialog header register themselves with their dialog reference.
  const dialogRef = {
    close: vi.fn(),
    dialogId: 'test-dialog',
    registerDescription: vi.fn(),
    unregisterDescription: vi.fn(),
  };
  const account = {
    load: vi.fn(),
    avatarSrc: signal<string | null>(options.avatarSrc ?? null),
    initials: signal('AL'),
    accountId: signal<string | null>('acc-1'),
  };
  const engine = {
    load: vi.fn().mockResolvedValue(undefined),
    export: vi.fn().mockResolvedValue(WEBP_BLOB()),
  };

  TestBed.configureTestingModule({
    imports: [
      AccountProfileDialog,
      TranslocoTestingModule.forRoot({
        // Empty catalogs: a missing key renders as the key itself, which is what the specs read.
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
      }),
    ],
    providers: [
      provideRouter([]),
      { provide: Apollo, useValue: apollo },
      { provide: BrnDialogRef, useValue: dialogRef },
      { provide: DIALOG_DATA, useValue: { account: options.account ?? ACCOUNT } },
      { provide: CurrentAccountService, useValue: account },
      { provide: IMAGE_CROPPER_ENGINE, useValue: engine },
      {
        provide: LangService,
        useValue: {
          panel: signal([
            { id: 'lang-es', name: 'Español', iso6392: 'spa' },
            { id: 'lang-en', name: 'English', iso6392: 'eng' },
          ]),
        },
      },
    ],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

  const fixture = TestBed.createComponent(AccountProfileDialog);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, apollo, dialogRef, account, navigate, engine };
}

const el = <T extends HTMLElement = HTMLElement>(
  fixture: ComponentFixture<unknown>,
  selector: string,
): T => fixture.nativeElement.querySelector(selector) as T;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await fixture.whenStable();
  fixture.detectChanges();
}

/** Types a new email and the current password the server now demands for that change. */
function changeEmail(fixture: ComponentFixture<unknown>, email: string): void {
  type(fixture, '#profile-email', email);
  type(fixture, '[data-testid="profile-current-password"] input', 'Secret-1!');
}

function type(fixture: ComponentFixture<unknown>, selector: string, value: string): void {
  const input = el<HTMLInputElement>(fixture, selector);
  input.value = value;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

async function click(fixture: ComponentFixture<unknown>, selector: string): Promise<void> {
  el(fixture, selector).click();
  fixture.detectChanges();
  await settle(fixture);
}

function pickFile(fixture: ComponentFixture<unknown>, file: File): void {
  const input = el<HTMLInputElement>(fixture, '[data-testid="photo-input"]');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

describe('AccountProfileDialog', () => {
  beforeEach(() => {
    vi.spyOn(toast, 'success').mockImplementation(() => undefined as never);
  });
  afterEach(() => vi.restoreAllMocks());

  describe('opening', () => {
    it('opens on the Account section, prefilled from the session account', async () => {
      const { fixture } = await open();

      expect(el(fixture, '[data-testid="section-account"]').hidden).toBe(false);
      expect(el(fixture, '[data-testid="section-security"]').hidden).toBe(true);
      expect(el<HTMLInputElement>(fixture, '#profile-email').value).toBe('ana@example.com');
      expect(el<HTMLInputElement>(fixture, '#profile-username').value).toBe('ana');
      expect(el<HTMLInputElement>(fixture, '#profile-name').value).toBe('Ana');
      expect(el<HTMLInputElement>(fixture, '#profile-surname').value).toBe('López');
      expect(el<HTMLInputElement>(fixture, '#profile-mobile').value).toBe('600123123');
      const section = fixture.debugElement.query(By.directive(AccountProfileAccountSection));
      expect(section.componentInstance.signalForm.langId().value()).toBe('lang-es');
    });

    it('renders its description under the id the dialog is opened with', async () => {
      const { fixture } = await open();

      const description = fixture.nativeElement.querySelector('[data-slot="dialog-description"]');

      expect(description?.id).toBe(ACCOUNT_PROFILE_DESCRIPTION_ID);
    });

    it('keeps what was typed in Account when the user visits Security and comes back', async () => {
      const { fixture } = await open();
      type(fixture, '#profile-name', 'Ana María');

      await click(fixture, '[data-testid="nav-security"]');
      expect(el(fixture, '[data-testid="section-security"]').hidden).toBe(false);
      expect(el(fixture, '[data-testid="section-account"]').hidden).toBe(true);

      await click(fixture, '[data-testid="nav-account"]');
      expect(el<HTMLInputElement>(fixture, '#profile-name').value).toBe('Ana María');
    });
  });

  describe('2FA section', () => {
    const navEntry = (fixture: ComponentFixture<unknown>) =>
      fixture.nativeElement.querySelector('[data-testid="nav-two-factor"]') as HTMLElement | null;

    it('has no "2FA" entry when the capability is unavailable', async () => {
      const { fixture } = await open();

      expect(navEntry(fixture)).toBeNull();
      expect(fixture.nativeElement.querySelector('iam-account-profile-two-factor')).toBeNull();
    });

    it('adds a third navigation entry, labelled with its own key, when available', async () => {
      const { fixture } = await open({ twoFactor: { isAvailable: true } });

      expect(fixture.nativeElement.querySelectorAll('nav button')).toHaveLength(3);
      expect(navEntry(fixture)?.textContent).toContain('iam.profile.TwoFactorSection');
    });

    it('selecting it shows the block in its own section, never inside Security', async () => {
      const { fixture } = await open({ twoFactor: { isAvailable: true } });

      await click(fixture, '[data-testid="nav-two-factor"]');

      const section = el(fixture, '[data-testid="section-two-factor"]');
      expect(section.hidden).toBe(false);
      expect(section.localName).toBe('iam-account-profile-two-factor');
      expect(section.querySelector('[data-testid="two-factor"]')).not.toBeNull();
      expect(el(fixture, '[data-testid="section-security"]').hidden).toBe(true);
      expect(
        el(fixture, '[data-testid="section-security"]').querySelector(
          'iam-account-profile-two-factor',
        ),
      ).toBeNull();
    });

    it('reads the availability once: the dialog asks the status a single time', async () => {
      const { apollo } = await open({ twoFactor: { isAvailable: true } });

      expect(apollo.query).toHaveBeenCalledOnce();
    });

    it('starting an enrollment neither closes the dialog nor signs out', async () => {
      const { fixture, apollo, dialogRef, navigate } = await open({
        twoFactor: { isAvailable: true },
      });
      apollo.mutate.mockReturnValue(
        of({
          data: { iamEnrollTwoFactorMeAccount: { otpauthUri: 'otpauth://totp/x', secret: 'S' } },
        }),
      );
      await click(fixture, '[data-testid="nav-two-factor"]');

      await click(fixture, '[data-testid="activate"]');

      expect(el(fixture, 'au-two-factor-enrollment')).not.toBeNull();
      expect(dialogRef.close).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('saving the account data', () => {
    it('sends only the personal fields that changed and no id, then reloads the session', async () => {
      const { fixture, apollo, account, dialogRef } = await open();
      type(fixture, '#profile-name', 'Ana María');

      await click(fixture, '[data-testid="save-profile"]');

      expect(apollo.mutate).toHaveBeenCalledOnce();
      const { mutation, variables } = apollo.mutate.mock.calls[0][0];
      expect(mutation).toBe(updateMeAccountMutation);
      expect(variables).toEqual({
        payload: {
          user: { name: 'Ana María', surname: 'López', mobile: '600123123', langId: 'lang-es' },
        },
      });
      expect(account.load).toHaveBeenCalledOnce();
      expect(toast.success).toHaveBeenCalledOnce();
      expect(dialogRef.close).not.toHaveBeenCalled();
    });

    it('compares against what was last saved: reverting the email after a save sends it again', async () => {
      const { fixture, apollo } = await open();
      changeEmail(fixture, 'b@example.com');
      await click(fixture, '[data-testid="save-profile"]');
      changeEmail(fixture, 'ana@example.com');

      await click(fixture, '[data-testid="save-profile"]');

      expect(apollo.mutate.mock.calls[0][0].variables.payload.email).toBe('b@example.com');
      expect(apollo.mutate.mock.calls[1][0].variables.payload.email).toBe('ana@example.com');
    });

    it('keeps the old baseline when the save fails', async () => {
      const { fixture, apollo } = await open({
        mutate: throwError(() => new Error('uniqueEmail')),
      });
      changeEmail(fixture, 'b@example.com');
      await click(fixture, '[data-testid="save-profile"]');
      type(fixture, '#profile-email', 'ana@example.com');

      await click(fixture, '[data-testid="save-profile"]');

      expect(apollo.mutate.mock.calls[1][0].variables.payload).not.toHaveProperty('email');
    });

    describe('email change needs the current password', () => {
      const PASSWORD_FIELD = '[data-testid="profile-current-password"] input';

      function typePassword(fixture: ComponentFixture<unknown>, value: string): void {
        type(fixture, PASSWORD_FIELD, value);
      }

      it('shows the password field only while the email differs from the stored one', async () => {
        const { fixture } = await open();
        expect(el(fixture, PASSWORD_FIELD)).toBeNull();

        type(fixture, '#profile-email', 'b@example.com');
        expect(el(fixture, PASSWORD_FIELD)).not.toBeNull();

        type(fixture, '#profile-email', 'ana@example.com');
        expect(el(fixture, PASSWORD_FIELD)).toBeNull();
      });

      it('sends nothing for a changed email while the password is empty', async () => {
        const { fixture, apollo } = await open();
        type(fixture, '#profile-email', 'b@example.com');

        await click(fixture, '[data-testid="save-profile"]');

        expect(apollo.mutate).not.toHaveBeenCalled();
      });

      it('sends currentPassword together with the changed email', async () => {
        const { fixture, apollo } = await open();
        type(fixture, '#profile-email', 'b@example.com');
        typePassword(fixture, 'Secret-1!');

        await click(fixture, '[data-testid="save-profile"]');

        const { payload } = apollo.mutate.mock.calls[0][0].variables;
        expect(payload.email).toBe('b@example.com');
        expect(payload.currentPassword).toBe('Secret-1!');
      });

      it('asks for no password on a username-only change and sends none', async () => {
        const { fixture, apollo } = await open();
        type(fixture, '#profile-username', 'ana2');
        expect(el(fixture, PASSWORD_FIELD)).toBeNull();

        await click(fixture, '[data-testid="save-profile"]');

        expect(apollo.mutate.mock.calls[0][0].variables.payload).not.toHaveProperty(
          'currentPassword',
        );
      });

      it('hides the field and forgets the password once the email is saved', async () => {
        const { fixture, apollo } = await open();
        type(fixture, '#profile-email', 'b@example.com');
        typePassword(fixture, 'Secret-1!');
        await click(fixture, '[data-testid="save-profile"]');
        await settle(fixture);
        expect(el(fixture, PASSWORD_FIELD)).toBeNull();

        type(fixture, '#profile-email', 'c@example.com');
        expect(el<HTMLInputElement>(fixture, PASSWORD_FIELD).value).toBe('');
        expect(apollo.mutate).toHaveBeenCalledOnce();
      });
    });

    it('does not send a photo with the personal fields', async () => {
      const { fixture, apollo } = await open({ avatarSrc: PHOTO });

      await click(fixture, '[data-testid="save-profile"]');

      expect(apollo.mutate.mock.calls[0][0].variables.payload.user).not.toHaveProperty('avatar');
    });

    it('sends nothing while a required field is empty', async () => {
      const { fixture, apollo } = await open();
      type(fixture, '#profile-name', '');

      await click(fixture, '[data-testid="save-profile"]');

      expect(apollo.mutate).not.toHaveBeenCalled();
    });

    it('sends nothing for an email that is not an address', async () => {
      const { fixture, apollo } = await open();
      type(fixture, '#profile-email', 'not-an-email');

      await click(fixture, '[data-testid="save-profile"]');

      expect(apollo.mutate).not.toHaveBeenCalled();
    });

    it('keeps the dialog open and the typed values when the server refuses', async () => {
      const { fixture, account, dialogRef } = await open({
        mutate: throwError(() => new Error('uniqueUsername')),
      });
      type(fixture, '#profile-username', 'taken');

      await click(fixture, '[data-testid="save-profile"]');

      expect(account.load).not.toHaveBeenCalled();
      expect(dialogRef.close).not.toHaveBeenCalled();
      expect(el<HTMLInputElement>(fixture, '#profile-username').value).toBe('taken');
      expect(toast.success).not.toHaveBeenCalled();
    });

    it('offers no personal block for an account without a user', async () => {
      const { fixture, apollo } = await open({
        account: { id: 'acc-9', email: 'svc@example.com', username: 'svc', user: null },
      });

      expect(el(fixture, '#profile-name')).toBeNull();
      changeEmail(fixture, 'Svc.New@Example.com');
      await click(fixture, '[data-testid="save-profile"]');

      expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
        payload: { email: 'svc.new@example.com', currentPassword: 'Secret-1!' },
      });
    });
  });

  describe('the photo', () => {
    it('offers removal only when there is a photo', async () => {
      const without = await open();
      expect(el(without.fixture, '[data-testid="photo-remove"]')).toBeNull();
      TestBed.resetTestingModule();

      const withPhoto = await open({ avatarSrc: PHOTO });
      expect(el(withPhoto.fixture, '[data-testid="photo-remove"]')).not.toBeNull();
    });

    it('removing the photo sends user.avatar: null and reloads the session', async () => {
      const { fixture, apollo, account } = await open({ avatarSrc: PHOTO });

      await click(fixture, '[data-testid="photo-remove"]');

      expect(apollo.mutate).toHaveBeenCalledOnce();
      expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
        payload: { user: { avatar: null } },
      });
      expect(account.load).toHaveBeenCalledOnce();
    });

    it('shows the initials again once the session has no photo', async () => {
      const { fixture, account } = await open({ avatarSrc: PHOTO });
      // jsdom never fires `load`: mark the image loaded by hand, as the browser would.
      const avatar = fixture.debugElement.query(By.directive(HlmAvatar)).componentInstance;
      avatar['_image']()?.['_onLoad']();
      fixture.detectChanges();

      account.avatarSrc.set(null);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[hlmAvatarImage]')).toBeNull();
      expect(fixture.nativeElement.querySelector('[hlmAvatarFallback]')).not.toBeNull();
    });

    it('sends a cropped Blob as a WebP data URI, never the original file, and reloads the session', async () => {
      const { fixture, apollo, account, engine } = await open();
      pickFile(fixture, new File(['png-bytes'], 'me.png', { type: 'image/png' }));
      await settle(fixture);
      expect(el(fixture, 'au-image-cropper')).not.toBeNull();

      await click(fixture, '[data-testid="confirm"]');
      await vi.waitFor(() => expect(apollo.mutate).toHaveBeenCalledOnce());

      expect(engine.export.mock.calls[0][1]).toEqual({
        width: 256,
        height: 256,
        type: 'image/webp',
        quality: 0.9,
      });
      expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
        payload: { user: { avatar: 'data:image/webp;base64,UklGRg==' } },
      });
      await vi.waitFor(() => expect(account.load).toHaveBeenCalledOnce());
      await settle(fixture);
      expect(el(fixture, 'au-image-cropper')).toBeNull();
    });

    it('shows a translated message, sends nothing and keeps the cropper when the photo cannot be exported', async () => {
      const { fixture, apollo, engine } = await open();
      engine.export.mockResolvedValueOnce(null);
      pickFile(fixture, new File(['png-bytes'], 'me.png', { type: 'image/png' }));
      await settle(fixture);

      await click(fixture, '[data-testid="confirm"]');
      await settle(fixture);

      expect(el(fixture, '[data-testid="photo-error"]').textContent).toContain('PhotoExportFailed');
      expect(el(fixture, 'au-image-cropper')).not.toBeNull();
      expect(apollo.mutate).not.toHaveBeenCalled();
    });

    it('clears the export failure message once a retry succeeds', async () => {
      const { fixture, apollo, engine } = await open();
      engine.export.mockResolvedValueOnce(null);
      pickFile(fixture, new File(['png-bytes'], 'me.png', { type: 'image/png' }));
      await settle(fixture);
      await click(fixture, '[data-testid="confirm"]');
      await settle(fixture);
      expect(el(fixture, '[data-testid="photo-error"]')).not.toBeNull();

      await click(fixture, '[data-testid="confirm"]');
      await vi.waitFor(() => expect(apollo.mutate).toHaveBeenCalledOnce());
      await settle(fixture);

      expect(el(fixture, '[data-testid="photo-error"]')).toBeNull();
    });

    it('clears the export failure message when the crop is cancelled', async () => {
      const { fixture, engine } = await open();
      engine.export.mockResolvedValueOnce(null);
      pickFile(fixture, new File(['png-bytes'], 'me.png', { type: 'image/png' }));
      await settle(fixture);
      await click(fixture, '[data-testid="confirm"]');
      await settle(fixture);
      expect(el(fixture, '[data-testid="photo-error"]')).not.toBeNull();

      await click(fixture, '[data-testid="cancel"]');
      await settle(fixture);

      expect(el(fixture, '[data-testid="photo-error"]')).toBeNull();
      expect(el(fixture, 'au-image-cropper')).toBeNull();
    });

    it('discarding the crop sends nothing and closes the cropper', async () => {
      const { fixture, apollo } = await open();
      pickFile(fixture, new File(['png-bytes'], 'me.png', { type: 'image/png' }));
      await settle(fixture);

      await click(fixture, '[data-testid="cancel"]');

      expect(apollo.mutate).not.toHaveBeenCalled();
      expect(el(fixture, 'au-image-cropper')).toBeNull();
    });

    it.each(['image/gif', 'image/svg+xml'])(
      'refuses a %s file with a translated message and sends nothing',
      async (type) => {
        const { fixture, apollo } = await open();

        pickFile(fixture, new File(['x'], 'me', { type }));
        await settle(fixture);

        expect(el(fixture, '[data-testid="photo-error"]').textContent).toContain(
          'UnsupportedPhotoType',
        );
        expect(el(fixture, 'au-image-cropper')).toBeNull();
        expect(apollo.mutate).not.toHaveBeenCalled();
      },
    );

    it('clears the refusal once a valid file is chosen', async () => {
      const { fixture } = await open();
      pickFile(fixture, new File(['x'], 'me.gif', { type: 'image/gif' }));
      await settle(fixture);

      pickFile(fixture, new File(['x'], 'me.png', { type: 'image/png' }));
      await settle(fixture);

      expect(el(fixture, '[data-testid="photo-error"]')).toBeNull();
      expect(el(fixture, 'au-image-cropper')).not.toBeNull();
    });
  });

  describe('changing the password', () => {
    async function fillPasswords(
      fixture: ComponentFixture<unknown>,
      current: string,
      next: string,
      repeat: string,
    ) {
      await click(fixture, '[data-testid="nav-security"]');
      // The password inputs lose their `id` to the surrounding hlm-field, so they are read by
      // position: current, new, repeat.
      const inputs = [
        ...fixture.nativeElement.querySelectorAll('[data-testid="section-security"] input'),
      ] as HTMLInputElement[];
      expect(inputs).toHaveLength(3);
      [current, next, repeat].forEach((value, index) => {
        inputs[index].value = value;
        inputs[index].dispatchEvent(new Event('input'));
      });
      fixture.detectChanges();
    }

    it('sends both passwords, shows the notice, closes the dialog and signs out', async () => {
      const { fixture, apollo, dialogRef, navigate } = await open({
        mutate: of({ data: { iamChangePasswordMeAccount: true } }),
      });
      await fillPasswords(fixture, 'Old-pass1', 'New-pass2', 'New-pass2');

      await click(fixture, '[data-testid="change-password"]');

      expect(apollo.mutate).toHaveBeenCalledOnce();
      const { mutation, variables } = apollo.mutate.mock.calls[0][0];
      expect(mutation).toBe(changePasswordMeAccountMutation);
      expect(variables).toEqual({ currentPassword: 'Old-pass1', newPassword: 'New-pass2' });
      expect(toast.success).toHaveBeenCalledOnce();
      expect(dialogRef.close).toHaveBeenCalledOnce();
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/sign-out');
    });

    it('stays open, keeps the session and does not sign out when the server refuses', async () => {
      const { fixture, dialogRef, navigate, account } = await open({
        mutate: throwError(() => new Error('wrongCurrentPassword')),
      });
      await fillPasswords(fixture, 'Wrong-pass1', 'New-pass2', 'New-pass2');

      await click(fixture, '[data-testid="change-password"]');

      expect(dialogRef.close).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(toast.success).not.toHaveBeenCalled();
      expect(account.load).not.toHaveBeenCalled();
    });

    it.each([
      ['a weak new password', 'Old-pass1', 'weakpass', 'weakpass'],
      ['a repetition that differs', 'Old-pass1', 'New-pass2', 'New-pass3'],
      ['an empty current password', '', 'New-pass2', 'New-pass2'],
    ])('sends nothing for %s', async (_label, current, next, repeat) => {
      const { fixture, apollo, navigate } = await open();
      await fillPasswords(fixture, current, next, repeat);

      await click(fixture, '[data-testid="change-password"]');

      expect(apollo.mutate).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });
});
