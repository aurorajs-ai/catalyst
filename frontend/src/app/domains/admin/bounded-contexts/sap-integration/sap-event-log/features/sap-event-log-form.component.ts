/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type SapIntegrationSapEventLog } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-event-log-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="eventId"
          >
            {{ t('sap-integration.sap-event-log.EventId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="eventId"
            aria-required="true"
            [formField]="signalForm.eventId"
            hlmInput
          />
          @for (error of signalForm.eventId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="type"
          >
            {{ t('sap-integration.sap-event-log.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="type"
            aria-required="true"
            [formField]="signalForm.type"
            hlmInput
          />
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="time"
          >
            {{ t('sap-integration.sap-event-log.Time') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.time"
            inputId="time"
          />
          @for (error of signalForm.time().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="source"
          >
            {{ t('sap-integration.sap-event-log.Source') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="source"
            aria-required="true"
            [formField]="signalForm.source"
            hlmInput
          />
          @for (error of signalForm.source().errors(); track error.kind) {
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
            {{ t('sap-integration.sap-event-log.Status') }}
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
                {{ t('sap-integration.sap-event-log.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="RECEIVED">
                {{ t('sap-integration.sap-event-log.Status.RECEIVED') }}
              </hlm-select-item>
              <hlm-select-item value="PROCESSED">
                {{ t('sap-integration.sap-event-log.Status.PROCESSED') }}
              </hlm-select-item>
              <hlm-select-item value="DEAD_LETTERED">
                {{ t('sap-integration.sap-event-log.Status.DEAD_LETTERED') }}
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
            for="attempts"
          >
            {{ t('sap-integration.sap-event-log.Attempts') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="attempts"
            aria-required="true"
            type="number"
            [formField]="signalForm.attempts"
            step="1"
            hlmInput
          />
          @for (error of signalForm.attempts().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="lastAttemptAt"
          >
            {{ t('sap-integration.sap-event-log.LastAttemptAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.lastAttemptAt"
            inputId="lastAttemptAt"
          />
          @for (error of signalForm.lastAttemptAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="connectionId"
          >
            {{ t('sap-integration.sap-event-log.ConnectionId') }}
          </label>
          <input
            id="connectionId"
            [formField]="signalForm.connectionId"
            hlmInput
          />
          @for (error of signalForm.connectionId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SapEventLogFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapEventLog | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<SapIntegrationSapEventLog>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    eventId: string;
    type: string;
    time: string | null;
    source: string;
    payload: string | null;
    status: string | null;
    attempts: number | null;
    lastAttemptAt: string | null;
    connectionId: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      eventId: init?.eventId ?? '',
      type: init?.type ?? '',
      time: init?.time ?? null,
      source: init?.source ?? '',
      payload: init?.payload ?? null,
      status: init?.status ?? null,
      attempts: init?.attempts ?? null,
      lastAttemptAt: init?.lastAttemptAt ?? null,
      connectionId: init?.connectionId ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.eventId);
    maxLength(path.eventId, 128);
    required(path.type);
    maxLength(path.type, 255);
    required(path.time);
    required(path.source);
    maxLength(path.source, 510);
    required(path.status);
    required(path.attempts);
    maxLength(path.connectionId, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as SapIntegrationSapEventLog);
    });
  }
}
