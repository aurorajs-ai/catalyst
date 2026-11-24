/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type ToolsFileStorage,
  type ToolsFileStorageProviderEnum,
  type ToolsTestUnsavedConnectionFileStorageInput,
} from '@src/src/app/aurora.types';
import { lastValueFrom } from 'rxjs';
import { queryGetSecretTemplateFileStorage } from '../data-access/file-storage-actions.fetcher';
import { fileStorageStatusBadgeVariant } from '../file-storage.status';

@Component({
  selector: 'au-file-storage-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    NgIcon,
    HlmBadgeImports,
    HlmInputGroupImports,
  ],
  providers: [provideIcons({ lucideRefreshCw }), provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="file-storage-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.file-storage.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('tools.file-storage.Provider') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.provider"
            (valueChange)="onProviderChange($any($event))"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="provider"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.file-storage.Provider.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="SFTP">
                {{ t('tools.file-storage.Provider.SFTP') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @if (status(); as status) {
            <div>
              <hlm-badge
                data-testid="status"
                class="px-3"
                [attr.data-status]="status"
                [variant]="statusVariant(status)"
              >
                {{ t('tools.file-storage.Status.' + status) }}
              </hlm-badge>
            </div>
          }
          @for (error of signalForm.provider().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.file-storage.Secret') }}
            @if ((transportMode() ?? mode()) !== 'edit') {
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            }
          </label>
          <hlm-input-group>
            <textarea
              id="secret"
              class="min-h-40 font-mono"
              [formField]="signalForm.secret"
              [placeholder]="mode() === 'edit' ? t('tools.file-storage.SecretEditPlaceholder') : ''"
              spellcheck="false"
              autocomplete="off"
              hlmInputGroupTextarea
            ></textarea>
            <hlm-input-group-addon align="block-end">
              <button
                type="button"
                [disabled]="!signalForm.provider().value() || loadingTemplate()"
                data-action="reload-template"
                (click)="reloadTemplate()"
                hlmInputGroupButton
                variant="outline"
              >
                <ng-icon name="lucideRefreshCw" />
                {{ t('tools.file-storage.ReloadTemplate') }}
              </button>
            </hlm-input-group-addon>
          </hlm-input-group>
          @for (error of signalForm.secret().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class FileStorageFormComponent {
  // inputs
  readonly initial = input<ToolsFileStorage | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();
  // #region customizations
  // Latest server read of the record, used ONLY for the status badge. It is not the seed of the
  // model: a status refresh after a connection test must not discard what the user is typing.
  readonly refreshed = input<ToolsFileStorage | null>(null);
  // #endregion customizations

  private readonly injector = inject(Injector);

  // outputs
  readonly save = output<ToolsFileStorage>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    provider: string | null;
    secret: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      provider: init?.provider ?? null,
      // Write-only: the backend never returns a secret, and the form never seeds one.
      secret: '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    required(path.provider);
    required(path.secret, { when: () => (this.transportMode() ?? this.mode()) !== 'edit' });
    maxLength(path.secret, 4096);
  });

  // #region customizations
  // Read-only: the status is maintained by the server and never travels in the payload.
  protected readonly status = computed(() => (this.refreshed() ?? this.initial())?.status ?? null);
  protected readonly statusVariant = fileStorageStatusBadgeVariant;

  protected readonly loadingTemplate = signal(false);

  /**
   * The secret field holds something the user typed or loaded and that is not empty. An emptied
   * field means "keep the stored secret" in edit mode, so `dirty` alone is not enough; a reseed of
   * the model resets both.
   */
  readonly secretEdited = computed(() => {
    const secret = this.signalForm.secret();
    return secret.dirty() && secret.value().trim() !== '';
  });

  /** The data of the stateless test, from the CURRENT form; null while no provider is selected. */
  unsavedTestInput(): ToolsTestUnsavedConnectionFileStorageInput | null {
    const { provider, secret } = this.model();
    if (!provider) return null;
    return { provider: provider as ToolsFileStorageProviderEnum, secret };
  }

  // Provider already resolved to, so a change event that repeats the loaded value (the select
  // re-emits it on programmatic writes) does not overwrite the secret.
  private readonly knownProvider = linkedSignal<string | null>(
    () => this.initial()?.provider ?? null,
  );

  // Latest template request; an older response that arrives late is discarded.
  private templateRequest = 0;

  /** A provider was picked: fill the secret with the provider's template. */
  async onProviderChange(provider: string | null): Promise<void> {
    if (!provider || provider === this.knownProvider()) return;
    this.knownProvider.set(provider);
    await this.loadTemplate(provider);
  }

  /** Refills the secret with the template of the provider currently selected. */
  async reloadTemplate(): Promise<void> {
    const provider = this.signalForm.provider().value();
    if (!provider) return;
    await this.loadTemplate(provider);
  }

  private async loadTemplate(provider: string): Promise<void> {
    const request = ++this.templateRequest;
    this.loadingTemplate.set(true);
    try {
      const template = await lastValueFrom(
        runInInjectionContext(this.injector, () => queryGetSecretTemplateFileStorage(provider)),
      );
      if (template === null || request !== this.templateRequest) return;

      const secret = this.signalForm.secret();
      secret.value.set(template);
      secret.markAsDirty();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      if (request === this.templateRequest) this.loadingTemplate.set(false);
    }
  }
  // #endregion customizations

  submit(): void {
    submit(this.signalForm, async () => {
      const payload: Record<string, unknown> = { ...this.model() };
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['secret']) {
        delete payload['secret'];
      }
      this.save.emit(payload as unknown as ToolsFileStorage);
    });
  }
}
