/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type CommonAdministrativeAreaLevel1, type CommonCountry } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-administrative-area-level-1-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('common')],
  template: `
    <ng-container *transloco="let t; scope: 'common'">
      <form
        id="administrative-area-level-1-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('common.administrative-area-level-1.CountryId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.countryId"
            [itemToString]="countryItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="countryId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of countryOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.countryId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('common.administrative-area-level-1.Code') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="code"
            aria-required="true"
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
            {{ t('common.administrative-area-level-1.ExternalId') }}
          </label>
          <input
            id="externalId"
            [formField]="signalForm.externalId"
            hlmInput
          />
          @for (error of signalForm.externalId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('common.administrative-area-level-1.Name') }}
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
            {{ t('common.administrative-area-level-1.Slug') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="slug"
            aria-required="true"
            [formField]="signalForm.slug"
            hlmInput
          />
          @for (error of signalForm.slug().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('common.administrative-area-level-1.Latitude') }}
          </label>
          <input
            id="latitude"
            type="number"
            [formField]="signalForm.latitude"
            step="0.0000001"
            hlmInput
          />
          @for (error of signalForm.latitude().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('common.administrative-area-level-1.Longitude') }}
          </label>
          <input
            id="longitude"
            type="number"
            [formField]="signalForm.longitude"
            step="0.0000001"
            hlmInput
          />
          @for (error of signalForm.longitude().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('common.administrative-area-level-1.Zoom') }}
          </label>
          <input
            id="zoom"
            type="number"
            [formField]="signalForm.zoom"
            step="1"
            hlmInput
          />
          @for (error of signalForm.zoom().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('common.administrative-area-level-1.MapType') }}
          </label>
          <hlm-select [formField]="signalForm.mapType">
            <hlm-select-trigger
              class="w-full"
              buttonId="mapType"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('common.administrative-area-level-1.MapType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ROADMAP">
                {{ t('common.administrative-area-level-1.MapType.ROADMAP') }}
              </hlm-select-item>
              <hlm-select-item value="SATELLITE">
                {{ t('common.administrative-area-level-1.MapType.SATELLITE') }}
              </hlm-select-item>
              <hlm-select-item value="HYBRID">
                {{ t('common.administrative-area-level-1.MapType.HYBRID') }}
              </hlm-select-item>
              <hlm-select-item value="TERRAIN">
                {{ t('common.administrative-area-level-1.MapType.TERRAIN') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.mapType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AdministrativeAreaLevel1FormComponent {
  // inputs
  readonly initial = input<CommonAdministrativeAreaLevel1 | null>(null);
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
  readonly save = output<CommonAdministrativeAreaLevel1>();
  readonly cancel = output<void>();
  readonly countryOptions = input<CommonCountry[]>([]);

  // CommonCountry.name is optional at the GraphQL type level (isI18n field, translation may be
  // missing for a locale) even though the column itself is NOT NULL, so it fails itemLabelOf's
  // default `{ id: string; name: string }` overload. Passing the template explicitly (the same
  // '{name}' the default applies) drops to the looser `{ id: string }` overload instead.
  protected readonly countryItemToString = itemLabelOf(this.countryOptions, '{name}');

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    countryId: string | null;
    code: string;
    externalId: string;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      countryId: init?.countryId ?? null,
      code: init?.code ?? '',
      externalId: init?.externalId ?? '',
      name: init?.name ?? '',
      slug: init?.slug ?? '',
      latitude: init?.latitude ?? null,
      longitude: init?.longitude ?? null,
      zoom: init?.zoom ?? null,
      mapType: init?.mapType ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.countryId);
    required(path.code);
    maxLength(path.code, 8);
    maxLength(path.externalId, 64);
    required(path.name);
    maxLength(path.name, 128);
    required(path.slug);
    maxLength(path.slug, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as CommonAdministrativeAreaLevel1);
    });
  }
}
