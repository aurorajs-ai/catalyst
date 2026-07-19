/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { DateTimePicker, itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningIssueType,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionOrderPositionEvent,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-production-order-position-event-form',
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
  providers: [provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <form
        id="production-order-position-event-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="status"
          >
            {{ t('production-planning.production-order-position-event.Status') }}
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
                {{ t('production-planning.production-order-position-event.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="IN_PROGRESS">
                {{ t('production-planning.production-order-position-event.Status.IN_PROGRESS') }}
              </hlm-select-item>
              <hlm-select-item value="DONE">
                {{ t('production-planning.production-order-position-event.Status.DONE') }}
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
            for="processId"
          >
            {{ t('production-planning.production-order-position-event.ProcessId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.processId"
            [itemToString]="processItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="processId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of processOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.processId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="roomId"
          >
            {{ t('production-planning.production-order-position-event.RoomId') }}
          </label>
          <hlm-select
            [formField]="signalForm.roomId"
            [itemToString]="roomItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="roomId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of roomOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.roomId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="equipmentId"
          >
            {{ t('production-planning.production-order-position-event.EquipmentId') }}
          </label>
          <hlm-select
            [formField]="signalForm.equipmentId"
            [itemToString]="equipmentItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="equipmentId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of equipmentOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.equipmentId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="startAt"
          >
            {{ t('production-planning.production-order-position-event.StartAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.startAt"
            inputId="startAt"
          />
          @for (error of signalForm.startAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="endAt"
          >
            {{ t('production-planning.production-order-position-event.EndAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.endAt"
            inputId="endAt"
          />
          @for (error of signalForm.endAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="typeStop"
          >
            {{ t('production-planning.production-order-position-event.TypeStop') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.typeStop">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="typeStop"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('production-planning.production-order-position-event.TypeStop.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="WORK_STOP">
                {{ t('production-planning.production-order-position-event.TypeStop.WORK_STOP') }}
              </hlm-select-item>
              <hlm-select-item value="ISSUE">
                {{ t('production-planning.production-order-position-event.TypeStop.ISSUE') }}
              </hlm-select-item>
              <hlm-select-item value="PROCESS_COMPLETED">
                {{
                  t(
                    'production-planning.production-order-position-event.TypeStop.PROCESS_COMPLETED'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('production-planning.production-order-position-event.TypeStop.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.typeStop().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="issueTypeId"
          >
            {{ t('production-planning.production-order-position-event.IssueTypeId') }}
          </label>
          <hlm-select
            [formField]="signalForm.issueTypeId"
            [itemToString]="issueTypeItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="issueTypeId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of issueTypeOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.issueTypeId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="totalDuration"
          >
            {{ t('production-planning.production-order-position-event.TotalDuration') }}
          </label>
          <input
            id="totalDuration"
            type="number"
            [formField]="signalForm.totalDuration"
            step="1"
            hlmInput
          />
          @for (error of signalForm.totalDuration().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="observations"
          >
            {{ t('production-planning.production-order-position-event.Observations') }}
          </label>
          <textarea
            id="observations"
            [formField]="signalForm.observations"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.observations().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="totalWeight"
          >
            {{ t('production-planning.production-order-position-event.TotalWeight') }}
          </label>
          <input
            id="totalWeight"
            type="number"
            [formField]="signalForm.totalWeight"
            step="1"
            hlmInput
          />
          @for (error of signalForm.totalWeight().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ProductionOrderPositionEventFormComponent {
  // inputs
  readonly initial = input<ProductionPlanningProductionOrderPositionEvent | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ProductionPlanningProductionOrderPositionEvent>();
  readonly cancel = output<void>();
  readonly processOptions = input<ProductionPlanningProcess[]>([]);
  readonly roomOptions = input<ProductionPlanningRoom[]>([]);
  readonly equipmentOptions = input<ProductionPlanningEquipment[]>([]);
  readonly issueTypeOptions = input<ProductionPlanningIssueType[]>([]);

  protected readonly processItemToString = itemLabelOf(this.processOptions);
  protected readonly roomItemToString = itemLabelOf(this.roomOptions);
  protected readonly equipmentItemToString = itemLabelOf(this.equipmentOptions);
  protected readonly issueTypeItemToString = itemLabelOf(this.issueTypeOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    productionOrderPositionId: string | null;
    accountId: string | null;
    status: string | null;
    processId: string | null;
    roomId: string | null;
    equipmentId: string | null;
    startAt: string | null;
    endAt: string | null;
    typeStop: string | null;
    issueTypeId: string | null;
    totalDuration: number | null;
    observations: string;
    totalWeight: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      productionOrderPositionId: init?.productionOrderPositionId ?? null,
      accountId: init?.accountId ?? null,
      status: init?.status ?? null,
      processId: init?.processId ?? null,
      roomId: init?.roomId ?? null,
      equipmentId: init?.equipmentId ?? null,
      startAt: init?.startAt ?? null,
      endAt: init?.endAt ?? null,
      typeStop: init?.typeStop ?? null,
      issueTypeId: init?.issueTypeId ?? null,
      totalDuration: init?.totalDuration ?? null,
      observations: init?.observations ?? '',
      totalWeight: init?.totalWeight ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.status);
    required(path.processId);
    required(path.typeStop);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ProductionPlanningProductionOrderPositionEvent);
    });
  }
}
