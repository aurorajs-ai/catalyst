/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-sync-state-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="connectionId"
          >
            {{ t('sap-integration.sap-sync-state.ConnectionId') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="entityType"
          >
            {{ t('sap-integration.sap-sync-state.EntityType') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="lastSyncAt"
          >
            {{ t('sap-integration.sap-sync-state.LastSyncAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.lastSyncAt"
            inputId="lastSyncAt"
          />
          @for (error of signalForm.lastSyncAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="processedCount"
          >
            {{ t('sap-integration.sap-sync-state.ProcessedCount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="processedCount"
            aria-required="true"
            type="number"
            [formField]="signalForm.processedCount"
            step="1"
            hlmInput
          />
          @for (error of signalForm.processedCount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-5">
          <label
            hlmLabel
            for="failedCount"
          >
            {{ t('sap-integration.sap-sync-state.FailedCount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="failedCount"
            aria-required="true"
            type="number"
            [formField]="signalForm.failedCount"
            step="1"
            hlmInput
          />
          @for (error of signalForm.failedCount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SapSyncStateFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapSyncState | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<SapIntegrationSapSyncState>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    connectionId: string;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number | null;
    failedCount: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      connectionId: init?.connectionId ?? '',
      entityType: init?.entityType ?? '',
      lastSyncAt: init?.lastSyncAt ?? null,
      processedCount: init?.processedCount ?? null,
      failedCount: init?.failedCount ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.connectionId, 64);
    required(path.entityType);
    maxLength(path.entityType, 128);
    required(path.processedCount);
    required(path.failedCount);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as SapIntegrationSapSyncState);
    });
  }
}
