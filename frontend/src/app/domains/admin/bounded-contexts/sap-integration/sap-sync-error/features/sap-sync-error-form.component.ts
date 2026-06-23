/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type SapIntegrationSapSyncError } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-sync-error-form',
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
  ],
  providers: [provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="source"
          >
            {{ t('sap-integration.sap-sync-error.Source') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.source">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="source"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('sap-integration.sap-sync-error.Source.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="EVENT_MESH">
                {{ t('sap-integration.sap-sync-error.Source.EVENT_MESH') }}
              </hlm-select-item>
              <hlm-select-item value="POLLING">
                {{ t('sap-integration.sap-sync-error.Source.POLLING') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.source().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="entityType"
          >
            {{ t('sap-integration.sap-sync-error.EntityType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="entityType"
            aria-required="true"
            [formField]="signalForm.entityType"
            hlmInput
          />
          @for (error of signalForm.entityType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="entityKey"
          >
            {{ t('sap-integration.sap-sync-error.EntityKey') }}
          </label>
          <input
            id="entityKey"
            [formField]="signalForm.entityKey"
            hlmInput
          />
          @for (error of signalForm.entityKey().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="stage"
          >
            {{ t('sap-integration.sap-sync-error.Stage') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.stage">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="stage"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('sap-integration.sap-sync-error.Stage.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="FETCH">
                {{ t('sap-integration.sap-sync-error.Stage.FETCH') }}
              </hlm-select-item>
              <hlm-select-item value="PROJECT">
                {{ t('sap-integration.sap-sync-error.Stage.PROJECT') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.stage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="errorMessage"
          >
            {{ t('sap-integration.sap-sync-error.ErrorMessage') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <textarea
            id="errorMessage"
            aria-required="true"
            [formField]="signalForm.errorMessage"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.errorMessage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="eventId"
          >
            {{ t('sap-integration.sap-sync-error.EventId') }}
          </label>
          <input
            id="eventId"
            [formField]="signalForm.eventId"
            hlmInput
          />
          @for (error of signalForm.eventId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="connectionId"
          >
            {{ t('sap-integration.sap-sync-error.ConnectionId') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="occurredAt"
          >
            {{ t('sap-integration.sap-sync-error.OccurredAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.occurredAt"
            inputId="occurredAt"
          />
          @for (error of signalForm.occurredAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SapSyncErrorFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapSyncError | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<SapIntegrationSapSyncError>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    source: string | null;
    entityType: string;
    entityKey: string;
    stage: string | null;
    errorMessage: string;
    payload: string | null;
    eventId: string;
    connectionId: string;
    occurredAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      source: init?.source ?? null,
      entityType: init?.entityType ?? '',
      entityKey: init?.entityKey ?? '',
      stage: init?.stage ?? null,
      errorMessage: init?.errorMessage ?? '',
      payload: init?.payload ?? null,
      eventId: init?.eventId ?? '',
      connectionId: init?.connectionId ?? '',
      occurredAt: init?.occurredAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.source);
    required(path.entityType);
    maxLength(path.entityType, 128);
    maxLength(path.entityKey, 255);
    required(path.stage);
    required(path.errorMessage);
    maxLength(path.eventId, 128);
    maxLength(path.connectionId, 64);
    required(path.occurredAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as SapIntegrationSapSyncError);
    });
  }
}
