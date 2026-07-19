/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type CommonLang } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-lang-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('common')],
  template: `
    <ng-container *transloco="let t; scope: 'common'">
      <form
        id="lang-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('common.lang.Name') }}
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
            for="image"
          >
            {{ t('common.lang.Image') }}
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
            for="iso6392"
          >
            {{ t('common.lang.Iso6392') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="iso6392"
            aria-required="true"
            [formField]="signalForm.iso6392"
            hlmInput
          />
          @for (error of signalForm.iso6392().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="iso6393"
          >
            {{ t('common.lang.Iso6393') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="iso6393"
            aria-required="true"
            [formField]="signalForm.iso6393"
            hlmInput
          />
          @for (error of signalForm.iso6393().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ietf"
          >
            {{ t('common.lang.Ietf') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="ietf"
            aria-required="true"
            [formField]="signalForm.ietf"
            hlmInput
          />
          @for (error of signalForm.ietf().errors(); track error.kind) {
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
            {{ t('common.lang.CustomCode') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="dir"
          >
            {{ t('common.lang.Dir') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.dir">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="dir"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('common.lang.Dir.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="LTR">
                {{ t('common.lang.Dir.LTR') }}
              </hlm-select-item>
              <hlm-select-item value="RTL">
                {{ t('common.lang.Dir.RTL') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.dir().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="sort"
          >
            {{ t('common.lang.Sort') }}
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
        <hlm-field class="col-span-12 pt-9 md:col-span-12">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('common.lang.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class LangFormComponent {
  // inputs
  readonly initial = input<CommonLang | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<CommonLang>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    image: string;
    iso6392: string;
    iso6393: string;
    ietf: string;
    customCode: string;
    dir: string | null;
    sort: number | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      image: init?.image ?? '',
      iso6392: init?.iso6392 ?? '',
      iso6393: init?.iso6393 ?? '',
      ietf: init?.ietf ?? '',
      customCode: init?.customCode ?? '',
      dir: init?.dir ?? null,
      sort: init?.sort ?? null,
      isActive: init?.isActive ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    maxLength(path.image, 1022);
    required(path.iso6392);
    minLength(path.iso6392, 2);
    maxLength(path.iso6392, 2);
    required(path.iso6393);
    minLength(path.iso6393, 3);
    maxLength(path.iso6393, 3);
    required(path.ietf);
    minLength(path.ietf, 5);
    maxLength(path.ietf, 5);
    maxLength(path.customCode, 64);
    required(path.dir);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as CommonLang);
    });
  }
}
