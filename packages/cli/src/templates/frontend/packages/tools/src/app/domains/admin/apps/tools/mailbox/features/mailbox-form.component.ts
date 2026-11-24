/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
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
  type ToolsMailbox,
  ToolsMailboxDirectionEnum,
  type ToolsMailboxInboundProviderEnum,
  type ToolsMailboxOutboundProviderEnum,
  type ToolsTestUnsavedInboundConnectionMailboxInput,
  type ToolsTestUnsavedOutboundConnectionMailboxInput,
} from '@src/src/app/aurora.types';
import { lastValueFrom } from 'rxjs';
import { queryGetSecretTemplateMailbox } from '../data-access/mailbox-actions.fetcher';
import { mailboxStatusBadgeVariant } from '../mailbox.status';

type MailboxDirection = 'inbound' | 'outbound';

@Component({
  selector: 'au-mailbox-form',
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
        id="mailbox-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.mailbox.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.mailbox.Address') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="address"
            aria-required="true"
            [formField]="signalForm.address"
            hlmInput
          />
          @for (error of signalForm.address().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.mailbox.SenderName') }}
          </label>
          <input
            id="senderName"
            [formField]="signalForm.senderName"
            hlmInput
          />
          @for (error of signalForm.senderName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('tools.mailbox.InboundProvider') }}
          </label>
          <hlm-select
            [formField]="signalForm.inboundProvider"
            (valueChange)="onProviderChange('inbound', $any($event))"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="inboundProvider"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.mailbox.InboundProvider.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="GOOGLE">
                {{ t('tools.mailbox.InboundProvider.GOOGLE') }}
              </hlm-select-item>
              <hlm-select-item value="IMAP">
                {{ t('tools.mailbox.InboundProvider.IMAP') }}
              </hlm-select-item>
              <hlm-select-item value="MICROSOFT_365">
                {{ t('tools.mailbox.InboundProvider.MICROSOFT_365') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @if (inboundStatus(); as status) {
            <hlm-badge
              data-testid="inbound-status"
              [attr.data-status]="status"
              [variant]="statusVariant(status)"
            >
              {{ t('tools.mailbox.InboundStatus.' + status) }}
            </hlm-badge>
          }
          @for (error of signalForm.inboundProvider().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.mailbox.InboundSecret') }}
          </label>
          <hlm-input-group>
            <textarea
              id="inboundSecret"
              class="min-h-32 font-mono"
              [formField]="signalForm.inboundSecret"
              [placeholder]="mode() === 'edit' ? t('tools.mailbox.SecretEditPlaceholder') : ''"
              spellcheck="false"
              autocomplete="off"
              hlmInputGroupTextarea
            ></textarea>
            <hlm-input-group-addon align="block-end">
              <button
                type="button"
                [disabled]="!signalForm.inboundProvider().value() || loadingTemplate().inbound"
                data-action="reload-inbound-template"
                (click)="reloadTemplate('inbound')"
                hlmInputGroupButton
                variant="outline"
              >
                <ng-icon name="lucideRefreshCw" />
                {{ t('tools.mailbox.ReloadTemplate') }}
              </button>
            </hlm-input-group-addon>
          </hlm-input-group>
          @for (error of signalForm.inboundSecret().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('tools.mailbox.OutboundProvider') }}
          </label>
          <hlm-select
            [formField]="signalForm.outboundProvider"
            (valueChange)="onProviderChange('outbound', $any($event))"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="outboundProvider"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.mailbox.OutboundProvider.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="GOOGLE">
                {{ t('tools.mailbox.OutboundProvider.GOOGLE') }}
              </hlm-select-item>
              <hlm-select-item value="MICROSOFT_365">
                {{ t('tools.mailbox.OutboundProvider.MICROSOFT_365') }}
              </hlm-select-item>
              <hlm-select-item value="SMTP">
                {{ t('tools.mailbox.OutboundProvider.SMTP') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @if (outboundStatus(); as status) {
            <hlm-badge
              data-testid="outbound-status"
              [attr.data-status]="status"
              [variant]="statusVariant(status)"
            >
              {{ t('tools.mailbox.OutboundStatus.' + status) }}
            </hlm-badge>
          }
          @for (error of signalForm.outboundProvider().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.mailbox.OutboundSecret') }}
          </label>
          <hlm-input-group>
            <textarea
              id="outboundSecret"
              class="min-h-32 font-mono"
              [formField]="signalForm.outboundSecret"
              [placeholder]="mode() === 'edit' ? t('tools.mailbox.SecretEditPlaceholder') : ''"
              spellcheck="false"
              autocomplete="off"
              hlmInputGroupTextarea
            ></textarea>
            <hlm-input-group-addon align="block-end">
              <button
                type="button"
                [disabled]="!signalForm.outboundProvider().value() || loadingTemplate().outbound"
                data-action="reload-outbound-template"
                (click)="reloadTemplate('outbound')"
                hlmInputGroupButton
                variant="outline"
              >
                <ng-icon name="lucideRefreshCw" />
                {{ t('tools.mailbox.ReloadTemplate') }}
              </button>
            </hlm-input-group-addon>
          </hlm-input-group>
          @for (error of signalForm.outboundSecret().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class MailboxFormComponent {
  // inputs
  readonly initial = input<ToolsMailbox | null>(null);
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
  // Latest server read of the record, used ONLY for the status badges. It is not the seed of the
  // model: a status refresh after a connection test must not discard what the user is typing.
  readonly refreshed = input<ToolsMailbox | null>(null);
  // #endregion customizations

  private readonly injector = inject(Injector);

  // outputs
  readonly save = output<ToolsMailbox>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    address: string;
    senderName: string;
    inboundProvider: string | null;
    inboundSecret: string;
    outboundProvider: string | null;
    outboundSecret: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      address: init?.address ?? '',
      senderName: init?.senderName ?? '',
      inboundProvider: init?.inboundProvider ?? null,
      // Write-only: the backend never returns a secret, and the form never seeds one.
      inboundSecret: '',
      outboundProvider: init?.outboundProvider ?? null,
      outboundSecret: '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    required(path.address);
    maxLength(path.address, 128);
    maxLength(path.senderName, 128);
    maxLength(path.inboundSecret, 4096);
    maxLength(path.outboundSecret, 4096);
  });

  // #region customizations
  // Read-only: the statuses are maintained by the server and never travel in the payload.
  protected readonly inboundStatus = computed(
    () => (this.refreshed() ?? this.initial())?.inboundStatus ?? null,
  );
  protected readonly outboundStatus = computed(
    () => (this.refreshed() ?? this.initial())?.outboundStatus ?? null,
  );
  protected readonly statusVariant = mailboxStatusBadgeVariant;

  protected readonly loadingTemplate = signal({ inbound: false, outbound: false });

  /**
   * A direction secret is "edited" when the field holds something the user typed or loaded and it
   * is not empty. An emptied field means "keep the stored secret" in edit mode, so `dirty` alone is
   * not enough; a reseed of the model resets both.
   */
  readonly inboundSecretEdited = computed(() => {
    const secret = this.signalForm.inboundSecret();
    return secret.dirty() && secret.value().trim() !== '';
  });
  readonly outboundSecretEdited = computed(() => {
    const secret = this.signalForm.outboundSecret();
    return secret.dirty() && secret.value().trim() !== '';
  });

  /** The data of the stateless inbound test, from the CURRENT form; null without a provider. */
  unsavedInboundTestInput(): ToolsTestUnsavedInboundConnectionMailboxInput | null {
    const { inboundProvider, inboundSecret, address } = this.model();
    if (!inboundProvider) return null;
    return {
      provider: inboundProvider as ToolsMailboxInboundProviderEnum,
      secret: inboundSecret,
      address,
    };
  }

  /**
   * The data of the stateless outbound test, from the CURRENT form; null without a provider. The
   * recipient is asked by the dialog and added by the caller.
   */
  unsavedOutboundTestInput(): Omit<
    ToolsTestUnsavedOutboundConnectionMailboxInput,
    'recipient'
  > | null {
    const { outboundProvider, outboundSecret, address } = this.model();
    if (!outboundProvider) return null;
    return {
      provider: outboundProvider as ToolsMailboxOutboundProviderEnum,
      secret: outboundSecret,
      address,
    };
  }

  // Provider each direction has already been resolved to, so a change event that repeats the
  // loaded value (the select re-emits it on programmatic writes) does not overwrite the secret.
  private readonly knownProvider = linkedSignal(() => ({
    inbound: this.initial()?.inboundProvider ?? null,
    outbound: this.initial()?.outboundProvider ?? null,
  }));

  // Latest template request per direction; an older response that arrives late is discarded.
  private readonly templateRequest = { inbound: 0, outbound: 0 };

  /** A provider was picked: fill that direction's secret with the provider's template. */
  async onProviderChange(direction: MailboxDirection, provider: string | null): Promise<void> {
    if (!provider || provider === this.knownProvider()[direction]) return;
    this.knownProvider.update((known) => ({ ...known, [direction]: provider }));
    await this.loadTemplate(direction, provider);
  }

  /** Refills the secret with the template of the provider currently selected. */
  async reloadTemplate(direction: MailboxDirection): Promise<void> {
    const provider =
      direction === 'inbound'
        ? this.signalForm.inboundProvider().value()
        : this.signalForm.outboundProvider().value();
    if (!provider) return;
    await this.loadTemplate(direction, provider);
  }

  private async loadTemplate(direction: MailboxDirection, provider: string): Promise<void> {
    const request = ++this.templateRequest[direction];
    this.loadingTemplate.update((loading) => ({ ...loading, [direction]: true }));
    try {
      const template = await lastValueFrom(
        runInInjectionContext(this.injector, () =>
          queryGetSecretTemplateMailbox(
            direction === 'inbound'
              ? ToolsMailboxDirectionEnum.INBOUND
              : ToolsMailboxDirectionEnum.OUTBOUND,
            provider,
          ),
        ),
      );
      if (template === null || request !== this.templateRequest[direction]) return;

      const secret =
        direction === 'inbound'
          ? this.signalForm.inboundSecret()
          : this.signalForm.outboundSecret();
      secret.value.set(template);
      secret.markAsDirty();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      if (request === this.templateRequest[direction]) {
        this.loadingTemplate.update((loading) => ({ ...loading, [direction]: false }));
      }
    }
  }
  // #endregion customizations

  submit(): void {
    submit(this.signalForm, async () => {
      const payload: Record<string, unknown> = { ...this.model() };
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['inboundSecret']) {
        delete payload['inboundSecret'];
      }
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['outboundSecret']) {
        delete payload['outboundSecret'];
      }
      this.save.emit(payload as unknown as ToolsMailbox);
    });
  }
}
