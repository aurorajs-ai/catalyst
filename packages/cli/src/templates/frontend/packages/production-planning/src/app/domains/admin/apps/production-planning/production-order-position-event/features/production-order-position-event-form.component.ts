/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { Component, computed, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, required, submit } from '@angular/forms/signals';
import { DateTimePicker, itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningIssueType,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionOrderPositionEvent,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { formatSecondsAsHms, KilogramsInputDirective } from '../../shared';

// #region customizations — shown when the event has no duration to display
const EMPTY_DURATION = '—';
// #endregion customizations

@Component({
  selector: 'au-production-order-position-event-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
    KilogramsInputDirective,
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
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
          <label hlmFieldLabel>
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
          <label hlmFieldLabel>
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

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position-event.StartAt') }}
            <!-- #region customizations — required only once the event is DONE -->
            @if (isDone()) {
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            }
            <!-- #endregion customizations -->
          </label>
          <au-datetime-picker
            [formField]="signalForm.startAt"
            inputId="startAt"
          />
          @for (error of signalForm.startAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position-event.EndAt') }}
            <!-- #region customizations — required only once the event is DONE -->
            @if (isDone()) {
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            }
            <!-- #endregion customizations -->
          </label>
          <au-datetime-picker
            [formField]="signalForm.endAt"
            inputId="endAt"
          />
          @for (error of signalForm.endAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <!-- #region customizations — duration, read-only: the backend computes it; DONE events preview it from the dates being edited. Next to the dates it derives from; plain text at control height (h-9) so it aligns with them -->
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position-event.TotalDuration') }}
          </label>
          <span
            data-testid="total-duration"
            class="flex h-9 items-center text-sm font-medium tabular-nums"
          >
            {{ durationLabel() }}
          </span>
        </hlm-field>
        <!-- #endregion customizations -->

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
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
          <label hlmFieldLabel>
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

        <!-- #region customizations — weight typed in kilograms (stored grams) with the Kg addon -->
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position-event.TotalWeight') }}
          </label>
          <hlm-input-group>
            <input
              id="totalWeight"
              type="number"
              [formField]="signalForm.totalWeight"
              step="0.001"
              auKilogramsInput
              hlmInputGroupInput
            />
            <hlm-input-group-addon align="inline-end">
              <hlm-input-group-text>Kg</hlm-input-group-text>
            </hlm-input-group-addon>
          </hlm-input-group>
          @for (error of signalForm.totalWeight().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <!-- #endregion customizations -->

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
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
      </form>
    </ng-container>
  `,
})
export class ProductionOrderPositionEventFormComponent {
  // inputs
  readonly initial = input<ProductionPlanningProductionOrderPositionEvent | null>(null);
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
    processId: string | null;
    roomId: string | null;
    equipmentId: string | null;
    startAt: string | null;
    endAt: string | null;
    typeStop: string | null;
    issueTypeId: string | null;
    totalWeight: number | null;
    observations: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      productionOrderPositionId: init?.productionOrderPositionId ?? null,
      accountId: init?.accountId ?? null,
      processId: init?.processId ?? null,
      roomId: init?.roomId ?? null,
      equipmentId: init?.equipmentId ?? null,
      startAt: init?.startAt ?? null,
      endAt: init?.endAt ?? null,
      typeStop: init?.typeStop ?? null,
      issueTypeId: init?.issueTypeId ?? null,
      totalWeight: init?.totalWeight ?? null,
      observations: init?.observations ?? '',
    };
  });

  // #region customizations — status-driven rules; `initial()` is a plain input, so these are safe to read from the form schema
  protected readonly isDone = computed(() => this.initial()?.status === 'DONE');
  // #endregion customizations

  // disabled()'s `when` must not read the required `mode` input: the shell's
  // Save button reads `signalForm().invalid()` before this component's inputs
  // are bound, and that read throws NG0950. An effect runs after the binding.
  private readonly createOnlyEditTransport = signal(false);
  private readonly syncCreateOnlyEditTransport = effect(() => {
    this.createOnlyEditTransport.set((this.transportMode() ?? this.mode()) === 'edit');
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.processId);
    required(path.typeStop);
    // #region customizations — only the finish action closes an event; a DONE event needs both dates
    // also on create: a new event is stored IN_PROGRESS, and an endAt there would make it uneditable
    disabled(path.endAt, () => !this.isDone());
    required(path.startAt, { when: () => this.isDone() });
    required(path.endAt, { when: () => this.isDone() });
    // #endregion customizations
    disabled(path.productionOrderPositionId, { when: () => this.createOnlyEditTransport() });
  });

  // #region customizations — display only, never part of the save payload (`totalDuration` is not a form field)
  /** Mirrors the server rule `max(0, round((endAt - startAt) / 1000))`; falls back to the stored value. */
  protected readonly durationLabel = computed(() => {
    const { startAt, endAt } = this.model();
    const start = startAt ? Date.parse(startAt) : NaN;
    const end = endAt ? Date.parse(endAt) : NaN;
    if (this.isDone() && !Number.isNaN(start) && !Number.isNaN(end)) {
      return formatSecondsAsHms(Math.max(0, Math.round((end - start) / 1000)));
    }
    const stored = this.initial()?.totalDuration;
    return stored == null ? EMPTY_DURATION : formatSecondsAsHms(stored);
  });
  // #endregion customizations

  submit(): void {
    submit(this.signalForm, async () => {
      const { productionOrderPositionId, ...createOnlyRest } = this.model();
      this.save.emit(
        ((this.transportMode() ?? this.mode()) === 'edit'
          ? createOnlyRest
          : this.model()) as unknown as ProductionPlanningProductionOrderPositionEvent,
      );
    });
  }
}
