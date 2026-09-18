/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  readonly,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { ColorPickerImports, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type HubApp } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-app-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSwitchImports,
    ColorPickerImports,
  ],
  providers: [provideTranslocoScope('hub')],
  template: `
    <ng-container *transloco="let t; scope: 'hub'">
      <form
        id="app-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('hub.app.Code') }}
            @if (mode() === 'new') {
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            }
          </label>
          <input
            id="code"
            [attr.aria-required]="mode() === 'new'"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('hub.app.Name') }}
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
            {{ t('hub.app.Description') }}
          </label>
          <textarea
            id="description"
            [formField]="signalForm.description"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.description().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('hub.app.Url') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="url"
            aria-required="true"
            [formField]="signalForm.url"
            hlmInput
          />
          @for (error of signalForm.url().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('hub.app.Icon') }}
          </label>
          <input
            id="icon"
            [formField]="signalForm.icon"
            [placeholder]="t('hub.app.IconPlaceholder')"
            hlmInput
          />
          @for (error of signalForm.icon().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('hub.app.Color') }}
          </label>
          <au-color-picker
            [formField]="signalForm.color"
            [placeholder]="'#3B82F6'"
            inputId="color"
          />
          @for (error of signalForm.color().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <!-- #region customizations -->
        @if (mode() === 'new') {
          <hlm-field class="col-span-12">
            <label hlmFieldLabel>
              {{ t('hub.app.RedirectUri') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="redirectUri"
              [attr.aria-required]="mode() === 'new'"
              [formField]="signalForm.redirectUri"
              [placeholder]="t('hub.app.RedirectUriPlaceholder')"
              hlmInput
            />
            <p hlmFieldDescription>{{ t('hub.app.RedirectUriHint') }}</p>
            @for (error of signalForm.redirectUri().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }
        <!-- #endregion customizations -->
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('hub.app.Sort') }}
          </label>
          <input
            id="sort"
            type="number"
            [formField]="signalForm.sort"
            step="1"
            hlmInput
          />
          @for (error of signalForm.sort().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-4">
          <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
               reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
               it via closest(label). A static 'for' would WIN over that binding and could
               then disagree with the id the switch really renders. -->
          <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
               when a checkable control inside it is on. Spartan means that as a card
               affordance; a switch row does not want it. Neutralized here instead of in
               the vendored directive, so a Spartan update cannot silently bring it back. -->
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('hub.app.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AppFormComponent {
  // inputs
  readonly initial = input<HubApp | null>(null);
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

  // outputs
  readonly save = output<HubApp>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string;
    applicationId: string;
    code: string;
    name: string;
    url: string;
    description: string;
    icon: string;
    color: string;
    redirectUri: string;
    sort: number | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      /* #region customizations */
      // id and applicationId are pre-generated UUIDs so the create flow can link
      // HubApp to its OAuthApplication before persisting (BR-HUB-APP-006/009).
      id: init?.id ?? crypto.randomUUID(),
      applicationId: init?.applicationId ?? crypto.randomUUID(),
      /* #endregion customizations */
      code: init?.code ?? '',
      name: init?.name ?? '',
      url: init?.url ?? '',
      description: init?.description ?? '',
      icon: init?.icon ?? '',
      color: init?.color ?? '',
      /* #region customizations */
      // redirectUri is a create-only provisioning field, never stored on HubApp —
      // always starts empty, never seeded from initial.
      redirectUri: '',
      /* #endregion customizations */
      sort: init?.sort ?? null,
      isActive: init?.isActive ?? true,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    // code is the OAuth client_id — immutable after registration (BR-HUB-APP-012).
    // readonly() locks the control through the [formField] binding in edit mode.
    readonly(path.code, { when: () => this.mode() === 'edit' });

    required(path.name);
    maxLength(path.name, 128);

    required(path.url);
    maxLength(path.url, 2046);

    maxLength(path.icon, 2046);
    maxLength(path.color, 8);

    /* #region customizations */
    // redirectUri only exists in the create flow.
    required(path.redirectUri, { when: () => this.mode() === 'new' });
    // Absolute http(s) URL without a fragment. Empty is left to required().
    validate(path.redirectUri, () => {
      const val = this.model().redirectUri;
      if (!val) return [];
      try {
        const url = new URL(val);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
          return [{ kind: 'absoluteHttpUrl' }];
        }
        if (url.hash) {
          return [{ kind: 'absoluteHttpUrl' }];
        }
        return [];
      } catch {
        return [{ kind: 'absoluteHttpUrl' }];
      }
    });
    /* #endregion customizations */
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const snapshot = this.model();
      if (this.mode() === 'edit') {
        // code is immutable (BR-HUB-APP-012) and redirectUri is a create-only field
        // absent from HubUpdateAppByIdInput — sending it fails the mutation with a
        // GraphQL 400. Strip both from the edit payload.
        const { code: _code, redirectUri: _redirectUri, ...payload } = snapshot;
        this.save.emit(payload as unknown as HubApp);
      } else {
        this.save.emit(snapshot as unknown as HubApp);
      }
    });
  }
}
