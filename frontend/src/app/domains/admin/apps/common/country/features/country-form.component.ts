/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import {
  disabled,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type CommonCountry } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-country-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('common')],
  template: `
    <ng-container *transloco="let t; scope: 'common'">
      <form
        id="country-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="iso3166Alpha2"
          >
            {{ t('common.country.Iso3166Alpha2') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="iso3166Alpha2"
            aria-required="true"
            [formField]="signalForm.iso3166Alpha2"
            hlmInput
          />
          @for (error of signalForm.iso3166Alpha2().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="iso3166Alpha3"
          >
            {{ t('common.country.Iso3166Alpha3') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="iso3166Alpha3"
            aria-required="true"
            [formField]="signalForm.iso3166Alpha3"
            hlmInput
          />
          @for (error of signalForm.iso3166Alpha3().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="iso3166Numeric"
          >
            {{ t('common.country.Iso3166Numeric') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="iso3166Numeric"
            aria-required="true"
            [formField]="signalForm.iso3166Numeric"
            hlmInput
          />
          @for (error of signalForm.iso3166Numeric().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="customCode"
          >
            {{ t('common.country.CustomCode') }}
          </label>
          <input
            id="customCode"
            [formField]="signalForm.customCode"
            hlmInput
          />
          @for (error of signalForm.customCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="prefix"
          >
            {{ t('common.country.Prefix') }}
          </label>
          <input
            id="prefix"
            [formField]="signalForm.prefix"
            hlmInput
          />
          @for (error of signalForm.prefix().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="image"
          >
            {{ t('common.country.Image') }}
          </label>
          <input
            id="image"
            [formField]="signalForm.image"
            hlmInput
          />
          @for (error of signalForm.image().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sort"
          >
            {{ t('common.country.Sort') }}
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

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="latitude"
          >
            {{ t('common.country.Latitude') }}
          </label>
          <input
            id="latitude"
            type="number"
            [formField]="signalForm.latitude"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.latitude().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="longitude"
          >
            {{ t('common.country.Longitude') }}
          </label>
          <input
            id="longitude"
            type="number"
            [formField]="signalForm.longitude"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.longitude().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="zoom"
          >
            {{ t('common.country.Zoom') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="mapType"
          >
            {{ t('common.country.MapType') }}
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
                {{ t('common.country.MapType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ROADMAP">
                {{ t('common.country.MapType.ROADMAP') }}
              </hlm-select-item>
              <hlm-select-item value="SATELLITE">
                {{ t('common.country.MapType.SATELLITE') }}
              </hlm-select-item>
              <hlm-select-item value="HYBRID">
                {{ t('common.country.MapType.HYBRID') }}
              </hlm-select-item>
              <hlm-select-item value="TERRAIN">
                {{ t('common.country.MapType.TERRAIN') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.mapType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('common.country.Name') }}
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
          <label
            hlmLabel
            for="slug"
          >
            {{ t('common.country.Slug') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="administrativeAreaLevel1"
          >
            {{ t('common.country.AdministrativeAreaLevel1') }}
          </label>
          <input
            id="administrativeAreaLevel1"
            [formField]="signalForm.administrativeAreaLevel1"
            hlmInput
          />
          @for (error of signalForm.administrativeAreaLevel1().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="administrativeAreaLevel2"
          >
            {{ t('common.country.AdministrativeAreaLevel2') }}
          </label>
          <input
            id="administrativeAreaLevel2"
            [formField]="signalForm.administrativeAreaLevel2"
            hlmInput
          />
          @for (error of signalForm.administrativeAreaLevel2().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="administrativeAreaLevel3"
          >
            {{ t('common.country.AdministrativeAreaLevel3') }}
          </label>
          <input
            id="administrativeAreaLevel3"
            [formField]="signalForm.administrativeAreaLevel3"
            hlmInput
          />
          @for (error of signalForm.administrativeAreaLevel3().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CountryFormComponent {
  // inputs
  readonly initial = input<CommonCountry | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // D3: true while editing a translation whose language is not the base one —
  // disables every field in getNotI18nProperties (only the isI18n fields stay editable).
  readonly disableNotI18nFields = input<boolean>(false);

  // outputs
  readonly save = output<CommonCountry>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    customCode: string;
    prefix: string;
    image: string;
    sort: number | null;
    administrativeAreas: string | null;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: string | null;
    name: string;
    slug: string;
    administrativeAreaLevel1: string;
    administrativeAreaLevel2: string;
    administrativeAreaLevel3: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      iso3166Alpha2: init?.iso3166Alpha2 ?? '',
      iso3166Alpha3: init?.iso3166Alpha3 ?? '',
      iso3166Numeric: init?.iso3166Numeric ?? '',
      customCode: init?.customCode ?? '',
      prefix: init?.prefix ?? '',
      image: init?.image ?? '',
      sort: init?.sort ?? null,
      administrativeAreas: init?.administrativeAreas ?? null,
      latitude: init?.latitude ?? null,
      longitude: init?.longitude ?? null,
      zoom: init?.zoom ?? null,
      mapType: init?.mapType ?? null,
      name: init?.name ?? '',
      slug: init?.slug ?? '',
      administrativeAreaLevel1: init?.administrativeAreaLevel1 ?? '',
      administrativeAreaLevel2: init?.administrativeAreaLevel2 ?? '',
      administrativeAreaLevel3: init?.administrativeAreaLevel3 ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.iso3166Alpha2);
    minLength(path.iso3166Alpha2, 2);
    maxLength(path.iso3166Alpha2, 2);
    required(path.iso3166Alpha3);
    minLength(path.iso3166Alpha3, 3);
    maxLength(path.iso3166Alpha3, 3);
    required(path.iso3166Numeric);
    minLength(path.iso3166Numeric, 3);
    maxLength(path.iso3166Numeric, 3);
    maxLength(path.customCode, 64);
    maxLength(path.prefix, 5);
    maxLength(path.image, 1022);
    required(path.name);
    maxLength(path.name, 128);
    required(path.slug);
    maxLength(path.slug, 128);
    maxLength(path.administrativeAreaLevel1, 64);
    maxLength(path.administrativeAreaLevel2, 64);
    maxLength(path.administrativeAreaLevel3, 64);
    disabled(path.id, { when: () => this.disableNotI18nFields() });
    disabled(path.iso3166Alpha2, { when: () => this.disableNotI18nFields() });
    disabled(path.iso3166Alpha3, { when: () => this.disableNotI18nFields() });
    disabled(path.iso3166Numeric, { when: () => this.disableNotI18nFields() });
    disabled(path.customCode, { when: () => this.disableNotI18nFields() });
    disabled(path.prefix, { when: () => this.disableNotI18nFields() });
    disabled(path.image, { when: () => this.disableNotI18nFields() });
    disabled(path.sort, { when: () => this.disableNotI18nFields() });
    disabled(path.administrativeAreas, { when: () => this.disableNotI18nFields() });
    disabled(path.latitude, { when: () => this.disableNotI18nFields() });
    disabled(path.longitude, { when: () => this.disableNotI18nFields() });
    disabled(path.zoom, { when: () => this.disableNotI18nFields() });
    disabled(path.mapType, { when: () => this.disableNotI18nFields() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as CommonCountry);
    });
  }
}
