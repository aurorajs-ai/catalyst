/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type ToolsProcedure } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-procedure-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="procedure-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('tools.procedure.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="type"
          >
            {{ t('tools.procedure.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.procedure.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="FUNCTION">
                {{ t('tools.procedure.Type.FUNCTION') }}
              </hlm-select-item>
              <hlm-select-item value="PROCEDURE">
                {{ t('tools.procedure.Type.PROCEDURE') }}
              </hlm-select-item>
              <hlm-select-item value="TRIGGER">
                {{ t('tools.procedure.Type.TRIGGER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="version"
          >
            {{ t('tools.procedure.Version') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="version"
            aria-required="true"
            type="number"
            [formField]="signalForm.version"
            step="1"
            hlmInput
          />
          @for (error of signalForm.version().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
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
            {{ t('tools.procedure.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isExecuted"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isExecuted"
              inputId="isExecuted"
            />
            {{ t('tools.procedure.IsExecuted') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isUpdated"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isUpdated"
              inputId="isUpdated"
            />
            {{ t('tools.procedure.IsUpdated') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="upScript"
          >
            {{ t('tools.procedure.UpScript') }}
          </label>
          <textarea
            id="upScript"
            [formField]="signalForm.upScript"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.upScript().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="downScript"
          >
            {{ t('tools.procedure.DownScript') }}
          </label>
          <textarea
            id="downScript"
            [formField]="signalForm.downScript"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.downScript().errors(); track error.kind) {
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
            {{ t('tools.procedure.Sort') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="hash"
          >
            {{ t('tools.procedure.Hash') }}
          </label>
          <input
            id="hash"
            [formField]="signalForm.hash"
            hlmInput
          />
          @for (error of signalForm.hash().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="executedAt"
          >
            {{ t('tools.procedure.ExecutedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.executedAt"
            inputId="executedAt"
          />
          @for (error of signalForm.executedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-9">
          <label
            hlmLabel
            for="checkedAt"
          >
            {{ t('tools.procedure.CheckedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.checkedAt"
            inputId="checkedAt"
          />
          @for (error of signalForm.checkedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ProcedureFormComponent {
  // inputs
  readonly initial = input<ToolsProcedure | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ToolsProcedure>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    type: string | null;
    version: number | null;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string;
    downScript: string;
    sort: number | null;
    hash: string;
    executedAt: string | null;
    checkedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      type: init?.type ?? null,
      version: init?.version ?? null,
      isActive: init?.isActive ?? false,
      isExecuted: init?.isExecuted ?? false,
      isUpdated: init?.isUpdated ?? false,
      upScript: init?.upScript ?? '',
      downScript: init?.downScript ?? '',
      sort: init?.sort ?? null,
      hash: init?.hash ?? '',
      executedAt: init?.executedAt ?? null,
      checkedAt: init?.checkedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    required(path.type);
    required(path.version);
    maxLength(path.hash, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsProcedure);
    });
  }
}
