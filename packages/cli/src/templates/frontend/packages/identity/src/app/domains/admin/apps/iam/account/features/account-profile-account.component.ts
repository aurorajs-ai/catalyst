import {
  Component,
  computed,
  effect,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { email, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { AuroraPasswordInput, ImageCropper, itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCamera, lucideTrash2 } from '@ng-icons/lucide';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type CoreLang } from '@src/src/app/aurora.types';
import {
  blobToDataUri,
  isAllowedAvatarFile,
  isEmailChange,
  type ProfileValues,
} from '../data-access/account-profile.derive';

const EMPTY_VALUES: ProfileValues = {
  email: '',
  username: '',
  name: '',
  surname: '',
  mobile: '',
  langId: null,
  currentPassword: '',
};

/**
 * "Account" section of the profile dialog: the photo and the personal data of the session
 * account. Presentational: it emits what the owner asked for (`save`, `avatarChange`) and the
 * dialog decides how it is sent.
 */
@Component({
  selector: 'iam-account-profile-account',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    ImageCropper,
    AuroraPasswordInput,
    NgIcon,
    HlmAvatarImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('iam'), provideIcons({ lucideCamera, lucideTrash2 })],
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      class="space-y-6"
    >
      <div>
        <h4 class="text-base font-medium">{{ t('iam.profile.Account') }}</h4>
        <p class="text-muted-foreground text-sm">{{ t('iam.profile.AccountDescription') }}</p>
      </div>

      @if (hasUser()) {
        <div class="space-y-3">
          <div class="flex items-center gap-4">
            <hlm-avatar class="size-20">
              <!-- Rendered only with a photo: Spartan keeps a loaded image shown after its src is
                   cleared, so removing the photo would leave the alt text instead of the initials. -->
              @if (avatarSrc(); as src) {
                <img
                  [src]="src"
                  [alt]="t('iam.profile.PhotoAlt')"
                  hlmAvatarImage
                />
              }
              <span
                class="text-2xl"
                [class]="fallbackClass()"
                hlmAvatarFallback
              >
                {{ initials() }}
              </span>
            </hlm-avatar>
            <div class="flex flex-wrap gap-2">
              <input
                #photoInput
                data-testid="photo-input"
                type="file"
                class="hidden"
                accept="image/png,image/jpeg,image/webp"
                (change)="onFileSelected($event)"
              />
              <button
                data-testid="photo-change"
                type="button"
                [disabled]="photoSaving()"
                hlmBtn
                variant="outline"
                (click)="photoInput.click()"
              >
                <ng-icon name="lucideCamera" />
                {{ t('iam.profile.ChangePhoto') }}
              </button>
              @if (avatarSrc()) {
                <button
                  data-testid="photo-remove"
                  type="button"
                  [disabled]="photoSaving()"
                  hlmBtn
                  variant="ghost"
                  (click)="avatarChange.emit(null)"
                >
                  <ng-icon name="lucideTrash2" />
                  {{ t('iam.profile.RemovePhoto') }}
                </button>
              }
            </div>
          </div>
          @if (photoError(); as errorKey) {
            <p
              data-testid="photo-error"
              role="alert"
              class="text-destructive text-sm"
            >
              {{ t(errorKey) }}
            </p>
          }
          @if (cropSource(); as source) {
            <au-image-cropper
              [src]="source"
              [aspectRatio]="1"
              [confirmLabel]="t('iam.profile.CropPhotoConfirm')"
              [cancelLabel]="t('Cancel')"
              shape="circle"
              (cropped)="onCropped($event)"
              (cancelled)="onCropCancelled()"
              (failed)="photoError.set('iam.profile.PhotoExportFailed')"
            />
          }
        </div>
      }

      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submitForm()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>{{ t('iam.profile.Email') }}</label>
          <input
            id="profile-email"
            class="lowercase"
            [formField]="signalForm.email"
            hlmInput
            autocomplete="email"
          />
          @for (error of signalForm.email().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        @if (emailChanged()) {
          <hlm-field
            data-testid="profile-current-password"
            class="col-span-12 md:col-span-6"
          >
            <label hlmFieldLabel>{{ t('iam.profile.CurrentPassword') }}</label>
            <aurora-password-input
              [inputId]="'profile-current-password'"
              [formField]="signalForm.currentPassword"
              [showGenerate]="false"
              [autocomplete]="'current-password'"
              [showPasswordLabel]="t('ShowPassword')"
              [hidePasswordLabel]="t('HidePassword')"
            />
            @for (error of signalForm.currentPassword().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>{{ t('iam.profile.Username') }}</label>
          <input
            id="profile-username"
            class="lowercase"
            [formField]="signalForm.username"
            hlmInput
            autocomplete="username"
          />
          @for (error of signalForm.username().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        @if (hasUser()) {
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>{{ t('iam.profile.Name') }}</label>
            <input
              id="profile-name"
              aria-required="true"
              [formField]="signalForm.name"
              hlmInput
              autocomplete="given-name"
            />
            @for (error of signalForm.name().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>

          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>{{ t('iam.profile.Surname') }}</label>
            <input
              id="profile-surname"
              [formField]="signalForm.surname"
              hlmInput
              autocomplete="family-name"
            />
            @for (error of signalForm.surname().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>

          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>{{ t('iam.profile.Mobile') }}</label>
            <input
              id="profile-mobile"
              type="tel"
              [formField]="signalForm.mobile"
              hlmInput
              autocomplete="tel"
            />
            @for (error of signalForm.mobile().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>

          @if (langOptions().length > 0) {
            <hlm-field class="col-span-12 md:col-span-6">
              <label hlmFieldLabel>{{ t('iam.profile.Language') }}</label>
              <hlm-select
                [itemToString]="langItemToString"
                [formField]="signalForm.langId"
              >
                <hlm-select-trigger
                  class="w-full"
                  buttonId="profile-langId"
                >
                  <hlm-select-value placeholder="{{ t('Select') }}" />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  @for (lang of langOptions(); track lang.id) {
                    <hlm-select-item [value]="lang.id">{{ lang.name }}</hlm-select-item>
                  }
                </hlm-select-content>
              </hlm-select>
            </hlm-field>
          }
        }

        <div class="col-span-12 flex justify-end">
          <button
            data-testid="save-profile"
            type="submit"
            [disabled]="saving()"
            hlmBtn
          >
            {{ t('iam.profile.SaveChanges') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class AccountProfileAccountSection {
  // inputs — defaulted, never `input.required`: the schema below reads them while the form is
  // built, before Angular binds inputs (NG0950 otherwise).
  readonly values = input<ProfileValues>(EMPTY_VALUES);
  /** The email the server holds now (it moves after a save); the password is asked when it differs. */
  readonly storedEmail = input('');
  readonly hasUser = input(true);
  readonly langOptions = input<CoreLang[]>([]);
  readonly avatarSrc = input<string | null>(null);
  readonly initials = input('');
  readonly fallbackClass = input('');
  readonly saving = input(false);
  readonly photoSaving = input(false);

  // outputs
  readonly save = output<ProfileValues>();
  /** A data URI to set the photo, `null` to remove it. */
  readonly avatarChange = output<string | null>();

  // state
  protected readonly cropSource = signal<File | null>(null);
  /** Transloco key of the refusal of the last chosen file, `null` when there is none. */
  protected readonly photoError = signal<string | null>(null);
  protected readonly langItemToString = itemLabelOf(this.langOptions);

  // forms
  protected readonly model = linkedSignal<ProfileValues>(() => ({ ...this.values() }));
  protected readonly emailChanged = computed(() =>
    isEmailChange(this.model().email, this.storedEmail()),
  );
  readonly signalForm = form(this.model, (path) => {
    required(path.email);
    maxLength(path.email, 128);
    email(path.email);
    required(path.username);
    maxLength(path.username, 128);
    required(path.name, { when: () => this.hasUser() });
    maxLength(path.name, 128);
    maxLength(path.surname, 255);
    maxLength(path.mobile, 64);
    required(path.currentPassword, { when: () => this.emailChanged() });
  });

  // A saved email moves the baseline: the password that authorised it must not linger for the next change.
  private readonly forgetPasswordOnSave = effect(() => {
    this.storedEmail();
    untracked(() => this.model.update((model) => ({ ...model, currentPassword: '' })));
  });

  protected submitForm(): void {
    submit(this.signalForm, async () => this.save.emit({ ...this.model() }));
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Lets the same file be chosen again after a refusal or a discarded crop.
    input.value = '';
    if (!file) return;

    if (!isAllowedAvatarFile(file)) {
      this.cropSource.set(null);
      this.photoError.set('iam.profile.UnsupportedPhotoType');
      return;
    }
    this.photoError.set(null);
    this.cropSource.set(file);
  }

  protected onCropCancelled(): void {
    this.cropSource.set(null);
    this.photoError.set(null);
  }

  protected async onCropped(blob: Blob): Promise<void> {
    this.cropSource.set(null);
    this.photoError.set(null);
    this.avatarChange.emit(await blobToDataUri(blob));
  }
}
