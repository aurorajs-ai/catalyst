import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  inject,
  Injector,
  model,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { AuTwoFactorEnrollment } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { BrnInputOtp } from '@spartan-ng/brain/input-otp';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputOtpImports } from '@spartan-ng/helm/input-otp';
import { finalize, type Observable } from 'rxjs';
import {
  mutateActivateTwoFactor,
  mutateDisableTwoFactor,
  mutateEnrollTwoFactor,
  mutateRegenerateTwoFactorRecoveryCodes,
  queryTwoFactorStatus,
  type TwoFactorStatus,
} from '../data-access/account-two-factor.fetcher';

type TwoFactorView = 'idle' | 'enrolling' | 'recovery-codes' | 'regenerate' | 'disable';

const TOTP_CODE_PATTERN = /^\d{6}$/;

/**
 * Two-factor section of the profile dialog. It runs the self-service operations itself, because
 * nothing here touches the session — unlike a password change, enrolling, regenerating or
 * disabling never ends it. The dialog owns the status (it needs the availability to decide whether
 * the section exists at all) and passes it in; after an operation the block re-reads it and
 * writes it back through the model. A refusal needs no handling here: the Apollo error link
 * already shows the server's translated `iam.error.*` message, and the block simply stays as it
 * was. Renders nothing while the status is unknown or the capability is unavailable.
 */
@Component({
  selector: 'iam-account-profile-two-factor',
  imports: [
    NgTemplateOutlet,
    FormField,
    TranslocoDirective,
    AuTwoFactorEnrollment,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    BrnInputOtp,
    HlmInputOtpImports,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    @if (status(); as current) {
      @if (current.isAvailable) {
        <section
          *transloco="let t; scope: 'iam'"
          data-testid="two-factor"
          class="space-y-4 border-t pt-6"
        >
          <div>
            <h4 class="text-base font-medium">{{ t('iam.profile.TwoFactor') }}</h4>
            <p class="text-muted-foreground text-sm">{{ t('iam.profile.TwoFactorDescription') }}</p>
          </div>

          @switch (view()) {
            @case ('enrolling') {
              <au-two-factor-enrollment
                [otpauthUri]="enrollment()?.otpauthUri ?? null"
                [secret]="enrollment()?.secret ?? ''"
                [loading]="busy()"
                (codeSubmitted)="activate($event)"
              />
              <div class="flex justify-end">
                <button
                  data-testid="cancel-enrollment"
                  type="button"
                  variant="ghost"
                  hlmBtn
                  (click)="backToIdle()"
                >
                  {{ t('iam.profile.TwoFactorCancel') }}
                </button>
              </div>
            }
            @case ('recovery-codes') {
              <au-two-factor-enrollment
                [recoveryCodes]="recoveryCodes()"
                (done)="finishRecoveryCodes()"
              />
            }
            @case ('regenerate') {
              <ng-container *ngTemplateOutlet="prompt" />
            }
            @case ('disable') {
              <ng-container *ngTemplateOutlet="prompt" />
            }
            @default {
              @if (current.isEnabled) {
                <p class="text-sm">
                  <span class="font-medium">{{ t('iam.profile.TwoFactorActive') }}</span>
                  <span class="text-muted-foreground">
                    · {{ t('iam.profile.RecoveryCodesRemaining') }}:
                  </span>
                  <strong data-testid="remaining-codes">
                    {{ current.remainingRecoveryCodes }}
                  </strong>
                </p>
                @if (current.isRequired) {
                  <p class="text-muted-foreground text-sm">
                    {{ t('iam.profile.TwoFactorRequiredNotice') }}
                  </p>
                }
                <div class="flex flex-wrap justify-end gap-2">
                  <button
                    data-testid="regenerate"
                    type="button"
                    variant="outline"
                    hlmBtn
                    (click)="openPrompt('regenerate')"
                  >
                    {{ t('iam.profile.TwoFactorRegenerate') }}
                  </button>
                  @if (!current.isRequired) {
                    <button
                      data-testid="deactivate"
                      type="button"
                      variant="destructive"
                      hlmBtn
                      (click)="openPrompt('disable')"
                    >
                      {{ t('iam.profile.TwoFactorDeactivate') }}
                    </button>
                  }
                </div>
              } @else {
                <p class="text-muted-foreground text-sm">
                  {{ t('iam.profile.TwoFactorInactive') }}
                </p>
                <div class="flex justify-end">
                  <button
                    data-testid="activate"
                    type="button"
                    [disabled]="busy()"
                    hlmBtn
                    (click)="startEnrollment()"
                  >
                    {{ t('iam.profile.TwoFactorActivate') }}
                  </button>
                </div>
              }
            }
          }

          <ng-template #prompt>
            <form
              novalidate
              (submit)="$event.preventDefault(); submitPrompt()"
            >
              <hlm-field-group>
                <p class="text-muted-foreground text-sm">
                  {{
                    view() === 'regenerate'
                      ? t('iam.profile.TwoFactorRegeneratePrompt')
                      : t('iam.profile.TwoFactorDeactivatePrompt')
                  }}
                </p>
                <hlm-field
                  [class.items-center]="!useRecoveryCode()"
                  [class.text-center]="!useRecoveryCode()"
                >
                  <label
                    [class.justify-center]="!useRecoveryCode()"
                    hlmFieldLabel
                  >
                    {{
                      useRecoveryCode()
                        ? t('iam.profile.TwoFactorRecoveryCodeLabel')
                        : t('iam.profile.TwoFactorCodeLabel')
                    }}
                  </label>
                  @if (useRecoveryCode()) {
                    <input
                      data-testid="prompt-input"
                      type="text"
                      [formField]="promptForm.code"
                      autocomplete="one-time-code"
                      hlmInput
                    />
                  } @else {
                    <div class="flex justify-center">
                      <brn-input-otp
                        data-testid="prompt-input"
                        [formField]="promptForm.code"
                        [transformPaste]="digitsOnly"
                        hlmInputOtp
                        length="6"
                      >
                        <hlm-input-otp-group>
                          @for (index of firstHalf; track index) {
                            <hlm-input-otp-slot [index]="index" />
                          }
                        </hlm-input-otp-group>
                        <hlm-input-otp-separator />
                        <hlm-input-otp-group>
                          @for (index of secondHalf; track index) {
                            <hlm-input-otp-slot [index]="index" />
                          }
                        </hlm-input-otp-group>
                      </brn-input-otp>
                    </div>
                  }
                </hlm-field>
                <div class="flex flex-wrap justify-end gap-2">
                  @if (view() === 'disable') {
                    <button
                      data-testid="prompt-toggle"
                      type="button"
                      variant="link"
                      hlmBtn
                      (click)="toggleRecoveryCode()"
                    >
                      {{
                        useRecoveryCode()
                          ? t('iam.profile.TwoFactorUseAuthenticatorCode')
                          : t('iam.profile.TwoFactorUseRecoveryCode')
                      }}
                    </button>
                  }
                  <button
                    data-testid="cancel-prompt"
                    type="button"
                    variant="ghost"
                    hlmBtn
                    (click)="backToIdle()"
                  >
                    {{ t('iam.profile.TwoFactorCancel') }}
                  </button>
                  <button
                    data-testid="prompt-submit"
                    type="submit"
                    [disabled]="!proofValid() || busy()"
                    hlmBtn
                  >
                    {{ t('iam.profile.TwoFactorConfirm') }}
                  </button>
                </div>
              </hlm-field-group>
            </form>
          </ng-template>
        </section>
      }
    }
  `,
})
export class AccountProfileTwoFactor {
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);

  readonly status = model<TwoFactorStatus | null>(null);
  protected readonly view = signal<TwoFactorView>('idle');
  protected readonly busy = signal(false);
  protected readonly enrollment = signal<{ otpauthUri: string; secret: string } | null>(null);
  protected readonly recoveryCodes = signal<string[] | null>(null);

  // The code prompt shared by "Regenerate" (TOTP only) and "Deactivate" (TOTP or recovery code).
  protected readonly useRecoveryCode = signal(false);
  protected readonly promptModel = signal({ code: '' });
  protected readonly promptForm = form(this.promptModel);
  // Spartan's OTP input has no built-in separator: the 3 + 3 split is laid out here.
  protected readonly firstHalf = [0, 1, 2];
  protected readonly secondHalf = [3, 4, 5];
  /** Pasted codes often carry spaces or dashes ("123 456"); only the digits count. */
  protected readonly digitsOnly = (text: string): string => text.replace(/\D/g, '');

  protected readonly proofValid = computed(() => {
    const code = this.promptModel().code.trim();
    return this.useRecoveryCode() ? code !== '' : TOTP_CODE_PATTERN.test(code);
  });

  protected startEnrollment(): void {
    this.run(
      () => mutateEnrollTwoFactor(),
      (enrollment) => {
        if (!enrollment) return;
        this.enrollment.set(enrollment);
        this.view.set('enrolling');
      },
    );
  }

  protected activate(code: string): void {
    this.run(
      () => mutateActivateTwoFactor(code),
      (codes) => this.showRecoveryCodes(codes, 'iam.profile.TwoFactorActivated'),
    );
  }

  protected openPrompt(view: 'regenerate' | 'disable'): void {
    this.resetPrompt();
    this.view.set(view);
  }

  protected toggleRecoveryCode(): void {
    this.useRecoveryCode.update((current) => !current);
    this.promptModel.set({ code: '' });
  }

  protected submitPrompt(): void {
    if (!this.proofValid() || this.busy()) return;
    const code = this.promptModel().code.trim();

    if (this.view() === 'regenerate') {
      this.run(
        () => mutateRegenerateTwoFactorRecoveryCodes(code),
        (codes) => this.showRecoveryCodes(codes, 'iam.profile.TwoFactorRegenerated'),
      );
      return;
    }
    this.run(
      () => mutateDisableTwoFactor(this.useRecoveryCode() ? { recoveryCode: code } : { code }),
      (disabled) => {
        if (!disabled) return;
        toast.success(this.transloco.translate('iam.profile.TwoFactorDeactivated'));
        this.backToIdle();
        this.refresh();
      },
    );
  }

  /** The user confirmed having saved the codes: they are gone from memory and the count is re-read. */
  protected finishRecoveryCodes(): void {
    this.recoveryCodes.set(null);
    this.backToIdle();
    this.refresh();
  }

  protected backToIdle(): void {
    this.enrollment.set(null);
    this.resetPrompt();
    this.view.set('idle');
  }

  private showRecoveryCodes(codes: string[] | null, noticeKey: string): void {
    if (!codes) return;
    toast.success(this.transloco.translate(noticeKey));
    this.enrollment.set(null);
    this.resetPrompt();
    this.recoveryCodes.set(codes);
    this.view.set('recovery-codes');
  }

  private resetPrompt(): void {
    this.useRecoveryCode.set(false);
    this.promptModel.set({ code: '' });
  }

  private refresh(): void {
    runInInjectionContext(this.injector, () => queryTwoFactorStatus()).subscribe({
      next: (status) => this.status.set(status),
      error: () => this.status.set(null),
    });
  }

  private run<T>(operation: () => Observable<T>, onSuccess: (result: T) => void): void {
    this.busy.set(true);
    runInInjectionContext(this.injector, operation)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({ next: onSuccess, error: () => undefined });
  }
}
