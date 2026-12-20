/**
 * Combined account + user form for iam/account.
 * Overrides the codegen scaffold (blueprint/iam/account.module.yaml — see excludedFiles).
 * See `openspec/specs/iam-account-form/spec.md` for the behavioral contract.
 *
 * Migration: Reactive Forms → Angular Signal Forms (@angular/forms/signals).
 * D1 path: native validateAsync + rxResource for email/username async uniqueness.
 * D2: nested `user` kept always-present in the model; nulled only at submit.
 * D3: edit-mode type lock via disabled().
 * D4: custom validate() callbacks for passwordRule + matchOther.
 * D5: au-async-multiple-search-select (server search) for tenantIds;
 *     au-multiple-search-select for roleIds/tags/scopes.
 */
import {
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  runInInjectionContext,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  debounce,
  disabled,
  email,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
  validate,
  validateAsync,
} from '@angular/forms/signals';
import {
  AssistedFormService,
  AsyncMultipleSearchSelect,
  AuroraPasswordInput,
  CurrentAccountService,
  HlmPasswordStrength,
  HlmPasswordStrengthRules,
  itemLabelOf,
  MultipleSearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  IamAccountTypeEnum,
  OAuthClientGrantTypeEnum,
  type CoreLang,
  type IamAccount,
  type IamRole,
  type IamTag,
  type IamTenant,
  type OAuthClient,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { finalize, map } from 'rxjs';
import {
  checkUniqueEmailAccountQuery,
  checkUniqueUsernameAccountQuery,
} from '../../account/data-access/account.graphql';
import { mutateResetTwoFactorAccount } from '../data-access/account-two-factor.fetcher';

// ─── Constants ──────────────────────────────────────────────────────────────

const PASSWORD_RULES: HlmPasswordStrengthRules = {
  minLength: 8,
  digit: true,
  specialCharacter: true,
  lowerCase: true,
  upperCase: true,
};

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()+_\-=}{[\]|:;"/?.><,`~]/;

// ─── Model shape ────────────────────────────────────────────────────────────

interface AccountFormUser {
  id: string | null;
  name: string;
  surname: string;
  langId: string | null;
  password: string;
  repeatPassword: string;
}

interface AccountFormModel {
  id: string | null;
  type: IamAccountTypeEnum | null;
  code: string;
  email: string;
  username: string;
  isActive: boolean;
  clientId: string | null;
  tags: string[];
  scopes: string[];
  tenantIds: string[];
  hasAddChildTenants: boolean;
  roleIds: string[];
  user: AccountFormUser;
}

@Component({
  selector: 'au-account-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    AuroraPasswordInput,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSwitchImports,
    HlmPasswordStrength,
    MultipleSearchSelect,
    AsyncMultipleSearchSelect,
    ToOptionsPipe,
    HlmAlertDialogImports,
    HlmButtonImports,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <form
        id="account-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <!-- #region ACCOUNT block ─────────────────────────────────────────── -->
        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('iam.account.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.type"
            (valueChange)="onTypeChange($event)"
          >
            <hlm-select-trigger
              class="w-full"
              [attr.aria-required]="true"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('iam.account.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="USER">{{ t('iam.account.Type.USER') }}</hlm-select-item>
              <hlm-select-item value="SERVICE">{{ t('iam.account.Type.SERVICE') }}</hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('iam.account.Code') }}
          </label>
          <input
            id="code"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        @if (showClientSelector()) {
          <hlm-field class="col-span-12 md:col-span-8">
            <label hlmFieldLabel>
              {{ t('iam.account.Client') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <hlm-select
              [itemToString]="clientItemToString"
              [formField]="signalForm.clientId"
              (valueChange)="onClientChange($event)"
            >
              <hlm-select-trigger
                class="w-full"
                buttonId="clientId"
              >
                <hlm-select-value placeholder="{{ t('Select') }}" />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                @for (client of filteredClients(); track client.id) {
                  <hlm-select-item [value]="client.id">{{ client.name }}</hlm-select-item>
                }
              </hlm-select-content>
            </hlm-select>
            @for (error of signalForm.clientId().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }

        <hlm-field class="col-span-12">
          <label hlmFieldLabel>
            {{ t('iam.account.Email') }}
          </label>
          <input
            id="email"
            [formField]="signalForm.email"
            hlmInput
            autocomplete="username"
            style="text-transform: lowercase"
          />
          @for (error of signalForm.email().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        @if (accountType() && !hasUser()) {
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('iam.account.Username') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="username-service"
              [formField]="signalForm.username"
              hlmInput
              autocomplete="username"
              style="text-transform: lowercase"
            />
            @for (error of signalForm.username().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }

        @if (showTenantsInput()) {
          <hlm-field class="col-span-12 md:col-span-8">
            <label hlmFieldLabel>
              {{ t('iam.account.Tenants') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <au-async-multiple-search-select
              [inputId]="'tenantIds'"
              [formField]="signalForm.tenantIds"
              [options]="tenantOptions() | toOptions: '{name}'"
              [selected]="initial()?.tenants | toOptions: '{name}'"
              [loading]="tenantLoading()"
              [placeholder]="t('Select')"
              [emptyMessage]="t('NoResults')"
              (searchChange)="tenantSearch.emit($event)"
              (loadMore)="tenantLoadMore.emit()"
            />
            @for (error of signalForm.tenantIds().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>

          <hlm-field class="col-span-12 pt-9 md:col-span-4">
            <label
              class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
              hlmFieldLabel
            >
              <hlm-switch
                class="mr-2"
                [formField]="signalForm.hasAddChildTenants"
                inputId="hasAddChildTenants"
              />
              {{ t('iam.account.AddChildTenants') }}
            </label>
          </hlm-field>
        }

        @if (tagOptions().length > 0) {
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('iam.account.Tags') }}
            </label>
            <au-multiple-search-select
              [inputId]="'tags'"
              [formField]="signalForm.tags"
              [options]="tagOptionsList()"
              [placeholder]="t('Select')"
              [emptyMessage]="t('NoResults')"
            />
          </hlm-field>
        }

        @if (scopeOptions().length > 0) {
          <hlm-field class="col-span-12 md:col-span-3">
            <label hlmFieldLabel>
              {{ t('iam.account.Scopes') }}
            </label>
            <au-multiple-search-select
              [inputId]="'scopes'"
              [formField]="signalForm.scopes"
              [options]="scopeOptionsList()"
              [placeholder]="t('Select')"
              [emptyMessage]="t('NoResults')"
            />
          </hlm-field>
        }

        @if (roleOptions().length > 0) {
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('iam.account.Roles') }}
            </label>
            <au-multiple-search-select
              [inputId]="'roleIds'"
              [formField]="signalForm.roleIds"
              [options]="roleOptions() | toOptions: '{name}'"
              [selected]="initial()?.roles | toOptions: '{name}'"
              [placeholder]="t('Select')"
              [emptyMessage]="t('NoResults')"
            />
          </hlm-field>
        }

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('iam.account.IsActive') }}
          </label>
        </hlm-field>
        <!-- #endregion ACCOUNT block -->

        <!-- #region USER block ────────────────────────────────────────────── -->
        @if (hasUser()) {
          <div class="col-span-12 mt-4 flex items-center gap-2 border-b pb-2 text-sm font-semibold">
            {{ t('iam.account.User') }}
          </div>

          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('iam.account.Name') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="user-name"
              aria-required="true"
              [formField]="signalForm.user.name"
              hlmInput
            />
            @for (error of signalForm.user.name().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>

          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('iam.account.Surname') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="user-surname"
              aria-required="true"
              [formField]="signalForm.user.surname"
              hlmInput
            />
            @for (error of signalForm.user.surname().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>

          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('iam.account.Username') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="username-user"
              aria-required="true"
              [formField]="signalForm.username"
              hlmInput
              autocomplete="username"
              style="text-transform: lowercase"
            />
            @for (error of signalForm.username().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>

          @if (langOptions().length > 0) {
            <hlm-field class="col-span-12 md:col-span-6">
              <label hlmFieldLabel>
                {{ t('iam.account.Language') }}
              </label>
              <hlm-select
                [itemToString]="langItemToString"
                [formField]="signalForm.user.langId"
              >
                <hlm-select-trigger
                  class="w-full"
                  buttonId="user-langId"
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

          <!-- T-201 follow-up: a locked (read-only, managed) view offers no Save, so the
               password field, its repeat field and the strength/requirements indicator are
               meaningless there — hide the whole block instead of merely disabling it. -->
          @if (!locked()) {
            <hlm-field class="col-span-12 md:col-span-6">
              <label hlmFieldLabel>
                {{ t('iam.account.Password') }}
                @if (mode() === 'new') {
                  <span
                    aria-hidden="true"
                    class="text-muted-foreground/70 align-top text-xs"
                  >
                    *
                  </span>
                }
              </label>
              <aurora-password-input
                [inputId]="'user-password'"
                [formField]="signalForm.user.password"
                [showPasswordLabel]="t('ShowPassword')"
                [hidePasswordLabel]="t('HidePassword')"
                [generatePasswordLabel]="t('GeneratePassword')"
                (generated)="onGeneratePassword($event)"
              />
              @for (error of signalForm.user.password().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>

            <div class="col-span-12 md:col-span-6">
              <au-hlm-password-strength
                [password]="model().user.password"
                [rules]="passwordRules"
              />
            </div>

            <hlm-field class="col-span-12 md:col-span-6">
              <label hlmFieldLabel>
                {{ t('iam.account.RepeatPassword') }}
              </label>
              <input
                id="user-repeatPassword"
                type="password"
                [formField]="signalForm.user.repeatPassword"
                hlmInput
                autocomplete="new-password"
              />
              @for (error of signalForm.user.repeatPassword().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- Two-factor state is shown here but never edited by this form: the only write is the
               dedicated reset, so it stays out of the model and out of the submit payload. -->
          @if (showTwoFactor()) {
            <div
              data-testid="two-factor-section"
              class="col-span-12 mt-4 flex items-center gap-2 border-b pb-2 text-sm font-semibold md:col-span-6 md:col-start-1"
            >
              {{ t('iam.account.TwoFactorSection') }}
            </div>
            <div
              class="col-span-12 flex flex-wrap items-center justify-between gap-2 md:col-span-6 md:col-start-1"
            >
              <p class="text-sm">
                <span class="font-medium">{{ t('iam.account.TwoFactor') }}:</span>
                <span
                  data-testid="two-factor-state"
                  class="text-muted-foreground"
                >
                  {{
                    twoFactorEnabled()
                      ? t('iam.account.TwoFactorActive')
                      : t('iam.account.TwoFactorInactive')
                  }}
                </span>
              </p>
              @if (canResetTwoFactor()) {
                <button
                  data-testid="reset-two-factor"
                  type="button"
                  [disabled]="!twoFactorEnabled() || resettingTwoFactor()"
                  variant="outline"
                  size="sm"
                  hlmBtn
                  (click)="resetDialog()?.open()"
                >
                  {{ t('iam.account.ResetTwoFactor') }}
                </button>
              }
            </div>
          }
        }
        <!-- #endregion USER block -->

        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>{{ t('iam.account.ResetTwoFactorTitle') }}</h2>
              <p hlmAlertDialogDescription>{{ t('iam.account.ResetTwoFactorDescription') }}</p>
            </hlm-alert-dialog-header>
            <hlm-alert-dialog-footer>
              <button
                data-testid="reset-two-factor-cancel"
                type="button"
                hlmAlertDialogCancel
                (click)="ctx.close()"
              >
                {{ t('iam.account.ResetTwoFactorCancel') }}
              </button>
              <button
                data-testid="reset-two-factor-confirm"
                type="button"
                hlmAlertDialogAction
                (click)="resetTwoFactor(); ctx.close()"
              >
                {{ t('iam.account.ResetTwoFactorConfirm') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>
      </form>
    </ng-container>
  `,
})
export class AccountFormComponent {
  // injections
  private readonly apollo = inject(Apollo);
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);
  private readonly currentAccount = inject(CurrentAccountService);

  // inputs
  readonly initial = input<IamAccount | null>(null);
  // `input` with a default (NOT `input.required`): the schema's `disabled(type)`
  // reads mode() during eager form construction, before inputs bind — a required
  // input would throw NG0950 there. Defaulting to 'new' keeps that early read safe;
  // the real value ('new'|'edit') is always provided by the host before render.
  readonly mode = input<'new' | 'edit'>('new');
  // Live options of the async tenant selector: the host replaces them on every search.
  readonly tenantOptions = input<IamTenant[]>([]);
  readonly tenantLoading = input(false);
  // First page from the resolver, unaffected by searches: it alone decides whether the field is
  // shown (more than one tenant) and the new-mode auto-select (exactly one).
  readonly tenantSeed = input<IamTenant[]>([]);
  readonly roleOptions = input<IamRole[]>([]);
  readonly tagOptions = input<IamTag[]>([]);
  readonly clientOptions = input<OAuthClient[]>([]);
  readonly langOptions = input<CoreLang[]>([]);
  // T-201: a managed account (managedBy != null) is shown read-only — every field disabled,
  // no Save. Same defaulted-input reasoning as `mode` above: the schema's `disabled()` calls
  // read this eagerly at form construction, before inputs bind.
  readonly locked = input<boolean>(false);

  // outputs
  readonly save = output<IamAccount>();
  readonly cancel = output<void>();
  readonly tenantSearch = output<string>();
  readonly tenantLoadMore = output<void>();

  // constants
  protected readonly passwordRules = PASSWORD_RULES;

  // ─── Model (D2: user always present, nulled only at submit) ─────────────

  protected readonly model = linkedSignal<AccountFormModel>(() => {
    const init = this.initial();
    const userInit = (init as IamAccount & { user?: Record<string, unknown> | null })?.user ?? null;

    return {
      id: init?.id ?? null,
      type: (init?.type as IamAccountTypeEnum | null) ?? null,
      code: init?.code ?? '',
      email: init?.email ?? '',
      username: init?.username ?? '',
      isActive: init?.isActive ?? true,
      clientId: init?.clientId ?? null,
      tags: (init?.tags ?? []).filter((v): v is string => typeof v === 'string'),
      scopes: (init?.scopes ?? []).filter((v): v is string => typeof v === 'string'),
      tenantIds: (init?.tenants ?? []).flatMap((t) => (t?.id ? [t.id] : [])),
      hasAddChildTenants: init?.hasAddChildTenants ?? false,
      roleIds: (init?.roles ?? []).flatMap((r) => (r?.id ? [r.id] : [])),
      user: {
        id: (userInit?.['id'] as string | null) ?? null,
        name: (userInit?.['name'] as string) ?? '',
        surname: (userInit?.['surname'] as string) ?? '',
        langId: (userInit?.['langId'] as string | null) ?? null,
        password: '',
        repeatPassword: '',
      },
    };
  });

  // ─── Two-factor state (read-only here; the administrator reset is its only write) ──────────

  /** Seeds from the loaded user; the reset flips it locally, a new `initial` re-seeds it. */
  protected readonly twoFactorEnabled = linkedSignal<boolean>(
    () =>
      (this.initial() as (IamAccount & { user?: Record<string, unknown> | null }) | null)?.user?.[
        'isTwoFactorAuthenticationEnabled'
      ] === true,
  );
  protected readonly resettingTwoFactor = signal(false);
  protected readonly resetDialog = viewChild(HlmAlertDialog);
  protected readonly showTwoFactor = computed(() => this.mode() === 'edit' && this.hasUser());
  // Permission is the only gate: the reset is not an account update, so a managed (locked)
  // record keeps it (design D-reset, BR-IAM-ACCOUNT-014).
  protected readonly canResetTwoFactor = computed(() =>
    this.currentAccount.hasPermission('iam.account.resetTwoFactor'),
  );

  // ─── Avoid-values for edit mode (async uniqueness) ───────────────────────

  private readonly avoidEmail = computed<string[]>(() => {
    const init = this.initial();
    if (this.mode() === 'edit' && init?.email) return [init.email.toLowerCase()];
    return [];
  });

  private readonly avoidUsername = computed<string[]>(() => {
    const init = this.initial();
    if (this.mode() === 'edit' && init?.username) return [init.username.toLowerCase()];
    return [];
  });

  // ─── Schema (D3, D4, D1 native validateAsync) ───────────────────────────

  readonly signalForm = form(this.model, (path) => {
    // type: required + D3 edit-mode lock via SF `disabled()`, NOT `readonly()`.
    // `hlm-select` is a non-native control: Signal Forms reaches it through
    // `host.setInputOnDirectives(...)`, which only lands a flag on the host
    // element if some directive there actually declares an input with that
    // exact name. `HlmSelect` forwards `disabled` from `BrnSelect` but never
    // declares `readonly` — so `readonly()` is silently dropped and the native
    // `<button>` stays enabled. `disabled()` is structural logic SF evaluates
    // EAGERLY at form construction, before inputs bind — which is why `mode` is
    // a defaulted `input` ('new'), NOT `input.required`: an early read of a
    // required input throws NG0950 and blanks the form. Neither flag strips the
    // value from the model, so it stays present and is submitted regardless.
    required(path.type);
    disabled(path.type, { when: () => this.mode() === 'edit' || this.locked() });

    // code
    maxLength(path.code, 64);

    // email: sync format validation + blur-debounced async uniqueness (D1 native)
    maxLength(path.email, 128);
    email(path.email);
    debounce(path.email, 'blur');
    validateAsync(path.email, {
      params: (ctx) => ({
        email: (ctx.value() ?? '').toLowerCase(),
        avoidEmails: this.avoidEmail(),
      }),
      factory: (paramsSignal) =>
        rxResource({
          params: paramsSignal,
          stream: ({ params: p }) => {
            if (!p || !p.email) return undefined as never;
            return this.apollo
              .query<{ iamCheckUniqueEmailAccount: boolean }>({
                query: checkUniqueEmailAccountQuery,
                variables: { email: p.email, avoidEmails: p.avoidEmails },
                fetchPolicy: 'no-cache',
              })
              .pipe(map((result) => result.data?.iamCheckUniqueEmailAccount ?? true));
          },
        }),
      onSuccess: (isAvailable) => (isAvailable ? [] : [{ kind: 'uniqueEmail' }]),
      onError: () => [],
    });

    // username: required + blur-debounced async uniqueness
    required(path.username);
    maxLength(path.username, 128);
    debounce(path.username, 'blur');
    validateAsync(path.username, {
      params: (ctx) => ({
        username: (ctx.value() ?? '').toLowerCase(),
        avoidUsernames: this.avoidUsername(),
      }),
      factory: (paramsSignal) =>
        rxResource({
          params: paramsSignal,
          stream: ({ params: p }) => {
            if (!p || !p.username) return undefined as never;
            return this.apollo
              .query<{ iamCheckUniqueUsernameAccount: boolean }>({
                query: checkUniqueUsernameAccountQuery,
                variables: { username: p.username, avoidUsernames: p.avoidUsernames },
                fetchPolicy: 'no-cache',
              })
              .pipe(map((result) => result.data?.iamCheckUniqueUsernameAccount ?? true));
          },
        }),
      onSuccess: (isAvailable) => (isAvailable ? [] : [{ kind: 'uniqueUsername' }]),
      onError: () => [],
    });

    // clientId: required for creation (any new account, including the zero-matching-client
    // case where the selector is hidden), not required in edit (it is a hidden field there).
    required(path.clientId, { when: () => this.mode() === 'new' });

    // tenantIds: at least one required when multiple options are shown.
    // Signal Forms `required` uses isEmpty() which only flags null/undefined/''/false/NaN;
    // an empty array [] is truthy so `required` does not fire. Use `validate()` instead.
    validate(path.tenantIds, () => {
      if (!this.showTenantsInput()) return [];
      const ids = this.model().tenantIds;
      if (!ids || ids.length === 0) return [{ kind: 'required' }];
      return [];
    });

    // user.name + user.surname: required only for USER type (D4)
    required(path.user.name, { when: () => this.hasUser() });
    maxLength(path.user.name, 128);
    required(path.user.surname, { when: () => this.hasUser() });
    maxLength(path.user.surname, 255);

    // user.password: required + rules only for new USER account (D4)
    required(path.user.password, {
      when: () => this.hasUser() && this.mode() === 'new',
    });
    minLength(path.user.password, 8, {
      when: () => this.hasUser(),
    });
    maxLength(path.user.password, 30);
    validate(path.user.password, () => {
      if (!this.hasUser()) return [];
      const value = this.model().user.password;
      if (!value) return [];
      const failed: string[] = [];
      if (!/[0-9]/.test(value)) failed.push('digit');
      if (!SPECIAL_CHAR_REGEX.test(value)) failed.push('specialCharacter');
      if (!/[a-z]/.test(value)) failed.push('lowerCase');
      if (!/[A-Z]/.test(value)) failed.push('upperCase');
      if (failed.length > 0) return [{ kind: 'passwordRule', failed }];
      return [];
    });

    // user.repeatPassword: required + match check (D4)
    required(path.user.repeatPassword, {
      when: () => this.hasUser() && this.mode() === 'new',
    });
    maxLength(path.user.repeatPassword, 30);
    validate(path.user.repeatPassword, () => {
      if (!this.hasUser()) return [];
      const pw = this.model().user.password;
      const repeat = this.model().user.repeatPassword;
      if (repeat === '' && pw === '') return [];
      if (pw !== repeat) return [{ kind: 'matchOther' }];
      return [];
    });

    // T-201: managed record lock — every other field disabled when `locked()` (View mode).
    // `type` is handled above (combined with the D3 edit-mode lock). user.password and
    // user.repeatPassword are NOT listed here: the template hides that whole block instead
    // of disabling it (T-201 follow-up, see the `@if (!locked())` around it) — a disabled()
    // declaration on a control the template never renders would be dead code.
    disabled(path.code, { when: () => this.locked() });
    disabled(path.clientId, { when: () => this.locked() });
    disabled(path.email, { when: () => this.locked() });
    disabled(path.username, { when: () => this.locked() });
    disabled(path.tenantIds, { when: () => this.locked() });
    disabled(path.hasAddChildTenants, { when: () => this.locked() });
    disabled(path.tags, { when: () => this.locked() });
    disabled(path.scopes, { when: () => this.locked() });
    disabled(path.roleIds, { when: () => this.locked() });
    disabled(path.isActive, { when: () => this.locked() });
    disabled(path.user.name, { when: () => this.locked() });
    disabled(path.user.surname, { when: () => this.locked() });
    disabled(path.user.langId, { when: () => this.locked() });
  });

  // ─── Derived state ───────────────────────────────────────────────────────

  // Memoize `type` so derived state (and the auto-select effect) react ONLY to
  // type changes — not to every model write. Otherwise `filteredClients` tracks
  // the whole `model` signal and returns a NEW array on each recompute, so the
  // auto-select effect writing `model.clientId` → model emits → filteredClients
  // re-emits (new ref) → effect re-fires → infinite loop that freezes the page
  // when exactly one client matches the selected type.
  protected readonly accountType = computed(() => this.model().type);

  // A USER account whose user was deleted is a valid state (BR-IAM-ACCOUNT-024): it is edited
  // without the user fields, which the API would discard.
  protected readonly hasUser = computed(
    () =>
      this.accountType() === IamAccountTypeEnum.USER &&
      (this.mode() === 'new' || this.initial()?.user != null),
  );

  protected readonly filteredClients = computed<OAuthClient[]>(() => {
    const type = this.accountType();
    if (!type) return this.clientOptions();
    const wantedGrantType =
      type === IamAccountTypeEnum.USER
        ? OAuthClientGrantTypeEnum.AUTHORIZATION_CODE
        : OAuthClientGrantTypeEnum.CLIENT_CREDENTIALS;
    return this.clientOptions().filter((client) => client.grantType === wantedGrantType);
  });

  readonly showClientSelector = computed(() => {
    if (this.mode() !== 'new') return false;
    return this.filteredClients().length > 1;
  });

  readonly showTenantsInput = computed(() => this.tenantSeed().length > 1);

  protected readonly clientItemToString = itemLabelOf(this.clientOptions);
  protected readonly langItemToString = itemLabelOf(this.langOptions);

  // scopeOptions derived from the selected client. linkedSignal (not signal+effect): the
  // edit-mode initial value is computed declaratively from initial().client; user-driven
  // writes (onClientChange / onTypeChange / single-client auto-select) override it between
  // recomputations, and it re-seeds if `initial()` changes — same pattern as `model`.
  protected readonly scopeOptions = linkedSignal<string[]>(() => {
    const init = this.initial();
    if (init && this.mode() === 'edit') {
      const client = (init as IamAccount & { client?: OAuthClient | null }).client;
      if (client) return this.extractScopeOptions(client);
    }
    return [];
  });

  protected readonly scopeOptionsList = computed(() =>
    this.scopeOptions().map((s) => ({ value: s, label: s })),
  );

  // tags are stored as a string[] of NAMES (the model hydrates `tags` from name strings,
  // and the submit payload must carry names). The `toOptions` pipe would set value=id (UUID),
  // which breaks edit hydration and corrupts the payload — so map name → value explicitly.
  protected readonly tagOptionsList = computed(() =>
    this.tagOptions().map((tag) => ({ value: tag.name, label: tag.name })),
  );

  // ─── Auto-select effects ─────────────────────────────────────────────────

  constructor() {
    // Hand-registered with the assisted-form registry: this form is excluded from codegen, so the
    // generator never emits the call that `hasAssistant: true` produces for generated forms.
    // `mode` goes in as the signal: read here it would still be the 'new' default, before the
    // host binds the real value.
    inject(AssistedFormService).register({
      formId: 'iam.account',
      mode: this.mode,
      form: this.signalForm,
      fields: [
        {
          name: 'type',
          kind: 'enum',
          labelKey: 'iam.account.Type',
          options: [
            { value: 'USER', labelKey: 'iam.account.Type.USER' },
            { value: 'SERVICE', labelKey: 'iam.account.Type.SERVICE' },
          ],
          isMasked: false,
        },
        { name: 'code', kind: 'text', labelKey: 'iam.account.Code', isMasked: false },
        { name: 'clientId', kind: 'relation', labelKey: 'iam.account.Client', isMasked: false },
        { name: 'email', kind: 'text', labelKey: 'iam.account.Email', isMasked: false },
        { name: 'username', kind: 'text', labelKey: 'iam.account.Username', isMasked: false },
        { name: 'tenantIds', kind: 'relation', labelKey: 'iam.account.Tenants', isMasked: false },
        {
          name: 'hasAddChildTenants',
          kind: 'boolean',
          labelKey: 'iam.account.AddChildTenants',
          options: [{ value: 'true' }, { value: 'false' }],
          isMasked: true,
        },
        { name: 'tags', kind: 'other', labelKey: 'iam.account.Tags', isMasked: false },
        { name: 'scopes', kind: 'other', labelKey: 'iam.account.Scopes', isMasked: false },
        { name: 'roleIds', kind: 'relation', labelKey: 'iam.account.Roles', isMasked: false },
        {
          name: 'isActive',
          kind: 'boolean',
          labelKey: 'iam.account.IsActive',
          options: [{ value: 'true' }, { value: 'false' }],
          isMasked: false,
        },
      ],
    });

    // Auto-select single tenant in new mode
    effect(() => {
      const tenants = this.tenantSeed();
      if (tenants.length === 1 && this.mode() === 'new') {
        this.model.update((m) => ({ ...m, tenantIds: [tenants[0].id] }));
      }
    });

    // Auto-select single client in new mode. The model write is a no-op when
    // clientId is already set (returns the same `m`, so the signal does not
    // emit) — defense-in-depth against the auto-select feedback loop.
    effect(() => {
      const clients = this.filteredClients();
      if (clients.length === 1 && this.mode() === 'new') {
        const id = clients[0].id;
        this.model.update((m) => (m.clientId === id ? m : { ...m, clientId: id }));
        this.scopeOptions.set(this.extractScopeOptions(clients[0]));
      }
    });
  }

  // ─── Event handlers ──────────────────────────────────────────────────────

  protected onTypeChange(value: IamAccountTypeEnum | null | undefined): void {
    if (!value || this.mode() !== 'new') return;
    // Idempotent writes: when clientId is already correct we return the SAME
    // model object so the signal does not emit. Without this, the [formField]
    // re-sync re-emits the select's (valueChange) → onTypeChange → model write
    // → re-sync → ... an infinite loop that freezes the page on type selection.
    const filtered = this.filteredClients();
    if (filtered.length === 1) {
      const id = filtered[0].id;
      this.model.update((m) => (m.clientId === id ? m : { ...m, clientId: id }));
      this.scopeOptions.set(this.extractScopeOptions(filtered[0]));
    } else if (filtered.length === 0) {
      this.model.update((m) => (m.clientId === null ? m : { ...m, clientId: null }));
      if (this.scopeOptions().length) this.scopeOptions.set([]);
    }
  }

  protected onClientChange(clientId: string | null | undefined): void {
    const client = this.clientOptions().find((option) => option.id === clientId);
    this.scopeOptions.set(client ? this.extractScopeOptions(client) : []);
  }

  protected onGeneratePassword(generated: string): void {
    // The <aurora-password-input> component already wrote `generated` into
    // signalForm.user.password (via formField().value.set). Mirror the same
    // value into repeatPassword so the confirm field stays in sync.
    this.model.update((m) => ({
      ...m,
      user: { ...m.user, repeatPassword: generated },
    }));
  }

  /** Confirmed in the dialog. A refusal needs no handling: the Apollo error link shows it. */
  protected resetTwoFactor(): void {
    const id = this.model().id;
    if (!id) return;

    this.resettingTwoFactor.set(true);
    runInInjectionContext(this.injector, () => mutateResetTwoFactorAccount(id))
      .pipe(finalize(() => this.resettingTwoFactor.set(false)))
      .subscribe({
        next: (reset) => {
          if (!reset) return;
          this.twoFactorEnabled.set(false);
          toast.success(this.transloco.translate('iam.account.ResetTwoFactorDone'));
        },
        error: () => undefined,
      });
  }

  // ─── Submit (D2, UUID generation, sanitization) ──────────────────────────

  submit(): void {
    // `ignoreValidators: 'none'` makes submit() gate on valid() (no errors AND no pending
    // validators). The default ('pending') only checks invalid(), so an in-flight async
    // uniqueness validator — which leaves the field `unknown`, not `invalid` — would let a
    // duplicate slip through in the race window before the debounced query resolves.
    submit(this.signalForm, {
      ignoreValidators: 'none',
      action: async () => {
        // Build a mutable snapshot; cast to allow user → null for SERVICE accounts (D2).
        const snapshot = this.model();
        const raw: Omit<AccountFormModel, 'user'> & { user: AccountFormUser | null } = {
          ...snapshot,
          user: { ...snapshot.user },
        };

        // Generate UUIDs for new mode
        if (this.mode() === 'new') {
          if (!raw.id) raw.id = crypto.randomUUID();
          if (raw.type === IamAccountTypeEnum.USER && raw.user) {
            const userId = raw.user.id ?? crypto.randomUUID();
            raw.user = { ...raw.user, id: userId, accountId: raw.id } as AccountFormUser & {
              accountId: string;
            };
          }
        }

        // Sanitize: lowercase email/username
        if (typeof raw.email === 'string') raw.email = raw.email.toLowerCase();
        if (typeof raw.username === 'string') raw.username = raw.username.toLowerCase();

        // Sanitize: null user for an account without one (D2)
        if (!this.hasUser()) {
          raw.user = null;
        } else if (raw.user) {
          // Strip repeatPassword (never part of the API payload).
          const { repeatPassword: _stripped, ...userWithoutRepeat } =
            raw.user as AccountFormUser & {
              accountId?: string;
              repeatPassword?: string;
            };
          raw.user = userWithoutRepeat as AccountFormUser;

          // Edit mode + empty password = "keep the current password". The key must be
          // ABSENT from the payload: sending '' hits the backend password validator
          // (min length 8) and 400s before the handler's own skip-empty guard runs.
          // Omitting it leaves the stored password untouched (the field is optional on
          // the update input and sanitizeRecord skips absent fields).
          if (this.mode() === 'edit' && !raw.user.password) {
            const { password: _omittedPassword, ...userWithoutPassword } = raw.user;
            raw.user = userWithoutPassword as AccountFormUser;
          }
        }

        this.save.emit(raw as unknown as IamAccount);
      },
    });
  }

  // ─── Private helpers ─────────────────────────────────────────────────────

  private extractScopeOptions(client: OAuthClient): string[] {
    const raw = (client as OAuthClient & { scopeOptions?: unknown }).scopeOptions;
    if (Array.isArray(raw)) return raw.filter((item): item is string => typeof item === 'string');
    return [];
  }
}
