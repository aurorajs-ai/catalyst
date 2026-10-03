import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
  type Signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { avatarFallbackClass, CurrentAccountService, LangService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideShieldCheck, lucideUserRound } from '@ng-icons/lucide';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { finalize, type Observable } from 'rxjs';
import {
  ACCOUNT_PROFILE_DESCRIPTION_ID,
  buildAvatarPayload,
  buildProfilePayload,
  profileValuesFromAccount,
  type ProfileAccountSource,
  type ProfileValues,
} from '../data-access/account-profile.derive';
import {
  mutateChangePasswordMeAccount,
  mutateUpdateMeAccount,
} from '../data-access/account-profile.fetcher';
import { AccountProfileAccountSection } from './account-profile-account.component';
import {
  AccountProfileSecuritySection,
  type ChangePasswordRequest,
} from './account-profile-security.component';

/** What `CurrentAccountIamAdapter.openProfile()` hands the dialog to prefill its forms. */
export interface AccountProfileDialogContext {
  account: ProfileAccountSource | null;
}

type ProfileSection = 'account' | 'security';

/**
 * The account profile: a modal over the current screen with two sections, "Account" (photo and
 * personal data) and "Security" (password). It is the container: sections are presentational and
 * emit what the owner asked for; this component sends it, reloads the session surface after a
 * profile or photo write and, after a password change, signs the user out.
 *
 * Opened lazily by `CurrentAccountIamAdapter.openProfile()` with the Spartan dialog service.
 */
@Component({
  selector: 'iam-account-profile-dialog',
  imports: [
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    HlmDialogImports,
    AccountProfileAccountSection,
    AccountProfileSecuritySection,
  ],
  providers: [provideTranslocoScope('iam'), provideIcons({ lucideShieldCheck, lucideUserRound })],
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      class="space-y-4"
    >
      <div hlmDialogHeader>
        <h3
          class="flex items-center gap-2 text-lg font-semibold"
          hlmDialogTitle
        >
          <ng-icon
            name="lucideUserRound"
            aria-hidden="true"
          />
          {{ t('iam.profile.Title') }}
        </h3>
        <!-- Not hlmDialogDescription: its Brain host directive registers after the container check
             (NG0100) and overrides the id; the dialog opens with ariaDescribedBy = this id. -->
        <p
          class="text-muted-foreground text-sm"
          [id]="descriptionId"
          data-slot="dialog-description"
        >
          {{ t('iam.profile.Subtitle') }}
        </p>
      </div>

      <div class="grid gap-6 md:grid-cols-[12rem_1fr]">
        <nav
          class="flex gap-1 md:flex-col"
          [attr.aria-label]="t('iam.profile.SectionsLabel')"
        >
          <button
            data-testid="nav-account"
            type="button"
            class="justify-start"
            [attr.aria-current]="section() === 'account' ? 'page' : null"
            [variant]="section() === 'account' ? 'secondary' : 'ghost'"
            hlmBtn
            (click)="section.set('account')"
          >
            <ng-icon name="lucideUserRound" />
            {{ t('iam.profile.Account') }}
          </button>
          <button
            data-testid="nav-security"
            type="button"
            class="justify-start"
            [attr.aria-current]="section() === 'security' ? 'page' : null"
            [variant]="section() === 'security' ? 'secondary' : 'ghost'"
            hlmBtn
            (click)="section.set('security')"
          >
            <ng-icon name="lucideShieldCheck" />
            {{ t('iam.profile.Security') }}
          </button>
        </nav>

        <div>
          <!-- Both sections stay mounted and the inactive one is hidden, so what was typed in
               Account survives a visit to Security. -->
          <iam-account-profile-account
            data-testid="section-account"
            [hidden]="section() !== 'account'"
            [values]="values"
            [hasUser]="hasUser"
            [langOptions]="langOptions()"
            [avatarSrc]="avatarSrc()"
            [initials]="initials()"
            [fallbackClass]="fallbackClass()"
            [saving]="savingProfile()"
            [photoSaving]="savingPhoto()"
            (save)="saveProfile($event)"
            (avatarChange)="changeAvatar($event)"
          />
          <iam-account-profile-security
            data-testid="section-security"
            [hidden]="section() !== 'security'"
            [saving]="changingPassword()"
            (changePassword)="changePassword($event)"
          />
        </div>
      </div>
    </div>
  `,
})
export class AccountProfileDialog {
  protected readonly descriptionId = ACCOUNT_PROFILE_DESCRIPTION_ID;

  // injections
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly dialogRef = inject(BrnDialogRef);
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly context = injectBrnDialogContext<AccountProfileDialogContext>();

  // session surface
  protected readonly langOptions = inject(LangService).panel;
  protected readonly avatarSrc: Signal<string | null> = this.currentAccount.avatarSrc;
  protected readonly initials = this.currentAccount.initials;
  protected readonly fallbackClass = computed(() =>
    avatarFallbackClass(this.currentAccount.accountId()),
  );

  // prefill: a snapshot taken when the dialog opens
  protected readonly values = profileValuesFromAccount(this.context.account);
  /** What the server holds for email and username: the baseline `saveProfile` compares against. */
  private readonly persisted = signal(this.values);
  protected readonly hasUser = this.context.account?.user != null;

  // state
  protected readonly section = signal<ProfileSection>('account');
  protected readonly savingProfile = signal(false);
  protected readonly savingPhoto = signal(false);
  protected readonly changingPassword = signal(false);

  protected saveProfile(values: ProfileValues): void {
    const payload = buildProfilePayload(values, this.hasUser, this.persisted());
    this.run(
      () => mutateUpdateMeAccount(payload),
      this.savingProfile,
      (saved) => {
        if (saved) {
          this.persisted.update((current) => ({
            ...current,
            email: payload.email ?? current.email,
            username: payload.username ?? current.username,
          }));
        }
        this.afterProfileWrite('iam.profile.Saved');
      },
    );
  }

  protected changeAvatar(avatar: string | null): void {
    this.run(
      () => mutateUpdateMeAccount(buildAvatarPayload(avatar)),
      this.savingPhoto,
      () => this.afterProfileWrite(avatar ? 'iam.profile.PhotoSaved' : 'iam.profile.PhotoRemoved'),
    );
  }

  protected changePassword({ currentPassword, newPassword }: ChangePasswordRequest): void {
    this.run(
      () => mutateChangePasswordMeAccount(currentPassword, newPassword),
      this.changingPassword,
      (changed) => {
        if (!changed) return;
        // The server has already revoked every session, this one included: leave through the
        // sign-out flow, which clears the local credentials and ends at the login.
        toast.success(this.transloco.translate('iam.profile.PasswordChanged'));
        this.dialogRef.close();
        void this.router.navigateByUrl('/sign-out');
      },
    );
  }

  private afterProfileWrite(noticeKey: string): void {
    toast.success(this.transloco.translate(noticeKey));
    this.currentAccount.load();
  }

  /**
   * Runs a fetcher in this component's injection context, raising `busy` for its duration. A
   * refusal needs no handling here: the Apollo error link has already shown the server's
   * translated message, and the dialog simply stays as it was.
   */
  private run<T>(
    operation: () => Observable<T>,
    busy: { set(value: boolean): void },
    onSuccess: (result: T) => void,
  ): void {
    busy.set(true);
    runInInjectionContext(this.injector, operation)
      .pipe(finalize(() => busy.set(false)))
      .subscribe({ next: onSuccess, error: () => undefined });
  }
}
