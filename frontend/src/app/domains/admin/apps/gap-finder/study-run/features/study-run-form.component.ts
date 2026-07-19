/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  DateTimePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type GapFinderStudy, type GapFinderStudyRun } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-study-run-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSelectImports,
    DateTimePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="study-run-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ticker"
          >
            {{ t('gap-finder.study-run.Ticker') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="ticker"
            aria-required="true"
            [formField]="signalForm.ticker"
            hlmInput
          />
          @for (error of signalForm.ticker().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="origin"
          >
            {{ t('gap-finder.study-run.Origin') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.origin">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="origin"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.study-run.Origin.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="MANUAL">
                {{ t('gap-finder.study-run.Origin.MANUAL') }}
              </hlm-select-item>
              <hlm-select-item value="IDEA">
                {{ t('gap-finder.study-run.Origin.IDEA') }}
              </hlm-select-item>
              <hlm-select-item value="SPECIAL_SITUATION">
                {{ t('gap-finder.study-run.Origin.SPECIAL_SITUATION') }}
              </hlm-select-item>
              <hlm-select-item value="REQUARTERLY">
                {{ t('gap-finder.study-run.Origin.REQUARTERLY') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.origin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="note"
          >
            {{ t('gap-finder.study-run.Note') }}
          </label>
          <textarea
            id="note"
            [formField]="signalForm.note"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.note().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="status"
          >
            {{ t('gap-finder.study-run.Status') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.status">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="status"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.study-run.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="QUEUED">
                {{ t('gap-finder.study-run.Status.QUEUED') }}
              </hlm-select-item>
              <hlm-select-item value="RUNNING">
                {{ t('gap-finder.study-run.Status.RUNNING') }}
              </hlm-select-item>
              <hlm-select-item value="DONE">
                {{ t('gap-finder.study-run.Status.DONE') }}
              </hlm-select-item>
              <hlm-select-item value="FAILED">
                {{ t('gap-finder.study-run.Status.FAILED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="currentStep"
          >
            {{ t('gap-finder.study-run.CurrentStep') }}
          </label>
          <hlm-select [formField]="signalForm.currentStep">
            <hlm-select-trigger
              class="w-full"
              buttonId="currentStep"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.study-run.CurrentStep.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="INGESTION">
                {{ t('gap-finder.study-run.CurrentStep.INGESTION') }}
              </hlm-select-item>
              <hlm-select-item value="PEERS">
                {{ t('gap-finder.study-run.CurrentStep.PEERS') }}
              </hlm-select-item>
              <hlm-select-item value="CALCULATION">
                {{ t('gap-finder.study-run.CurrentStep.CALCULATION') }}
              </hlm-select-item>
              <hlm-select-item value="SENTIMENT">
                {{ t('gap-finder.study-run.CurrentStep.SENTIMENT') }}
              </hlm-select-item>
              <hlm-select-item value="AI_ANALYSIS">
                {{ t('gap-finder.study-run.CurrentStep.AI_ANALYSIS') }}
              </hlm-select-item>
              <hlm-select-item value="PERSISTENCE">
                {{ t('gap-finder.study-run.CurrentStep.PERSISTENCE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.currentStep().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="studyId"
          >
            {{ t('gap-finder.study-run.StudyId') }}
          </label>
          <aurora-grid-select-element
            [inputId]="'studyId'"
            [formField]="signalForm.studyId"
            [options]="studyOptions()"
            [columns]="studyColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.study-run.StudyId')"
          />
          @for (error of signalForm.studyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="error"
          >
            {{ t('gap-finder.study-run.Error') }}
          </label>
          <textarea
            id="error"
            [formField]="signalForm.error"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.error().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="startedAt"
          >
            {{ t('gap-finder.study-run.StartedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.startedAt"
            inputId="startedAt"
          />
          @for (error of signalForm.startedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-9">
          <label
            hlmLabel
            for="finishedAt"
          >
            {{ t('gap-finder.study-run.FinishedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.finishedAt"
            inputId="finishedAt"
          />
          @for (error of signalForm.finishedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class StudyRunFormComponent {
  // inputs
  readonly initial = input<GapFinderStudyRun | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderStudyRun>();
  readonly cancel = output<void>();
  readonly studyOptions = input<GapFinderStudy[]>([]);
  readonly studyColumns = input<DataTableColumnDef<GapFinderStudy>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    ticker: string;
    origin: string | null;
    note: string;
    status: string | null;
    currentStep: string | null;
    studyId: string | null;
    error: string;
    startedAt: string | null;
    finishedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      ticker: init?.ticker ?? '',
      origin: init?.origin ?? null,
      note: init?.note ?? '',
      status: init?.status ?? null,
      currentStep: init?.currentStep ?? null,
      studyId: init?.studyId ?? null,
      error: init?.error ?? '',
      startedAt: init?.startedAt ?? null,
      finishedAt: init?.finishedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.ticker);
    maxLength(path.ticker, 16);
    required(path.origin);
    required(path.status);
    required(path.startedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderStudyRun);
    });
  }
}
