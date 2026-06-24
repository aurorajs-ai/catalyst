/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { Component, input, linkedSignal } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  readonly as readonlyField,
  required,
} from '@angular/forms/signals';
import { DateTimePicker } from '@aurora';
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
          </label>
          <input
            id="eventId"
            [formField]="signalForm.eventId"
            hlmInput
          />
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="type"
          >
            {{ t('sap-integration.sap-event-log.Type') }}
          </label>
          <input
            id="type"
            [formField]="signalForm.type"
            hlmInput
          />
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="time"
          >
            {{ t('sap-integration.sap-event-log.Time') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.time"
            inputId="time"
          />
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="source"
          >
            {{ t('sap-integration.sap-event-log.Source') }}
          </label>
          <input
            id="source"
            [formField]="signalForm.source"
            hlmInput
          />
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="status"
          >
            {{ t('sap-integration.sap-event-log.Status') }}
          </label>
          <hlm-select [formField]="signalForm.status">
            <hlm-select-trigger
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
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="attempts"
          >
            {{ t('sap-integration.sap-event-log.Attempts') }}
          </label>
          <input
            id="attempts"
            type="number"
            [formField]="signalForm.attempts"
            step="1"
            hlmInput
          />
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
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SapEventLogFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapEventLog | null>(null);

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

  // #region AI customizations
  readonly signalForm = form(this.model, (path) => {
    readonlyField(path.eventId);
    readonlyField(path.type);
    readonlyField(path.time);
    readonlyField(path.source);
    readonlyField(path.payload);
    readonlyField(path.status);
    readonlyField(path.attempts);
    readonlyField(path.lastAttemptAt);
    readonlyField(path.connectionId);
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
  // #endregion
}
