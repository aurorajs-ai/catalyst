/**
 * `TaskModelSelector` — the tarea→proveedor/modelo editable selector (design D6, FR-27,
 * add-gap-finder-ai-costs-view). DUMB by design: no data-access, no mutation call — it only renders
 * per-task name + mono monthly/unit cost + a model `<select>`, and EMITS the chosen
 * `(id, provider, model)` when the operator changes it. The page owns the mutation call + refetch
 * (`task-model-selector.flow.ts`'s `applyTaskModelChange`, design D6 — NOT optimistic).
 */
import { Component, computed, input, output } from '@angular/core';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import type { AiCostsModelOption, AiCostsTask } from '../../data-access/ai-costs.graphql';
import { formatEsNumber } from '../nullable-value/es-number-format';
import { NullableValue } from '../nullable-value/nullable-value.component';
import { deriveAvailableModelOptions, type TaskModelChange } from './task-model-selector.flow';

function optionKey(option: AiCostsModelOption): string {
  return `${option.provider}::${option.model}`;
}

@Component({
  selector: 'au-task-model-selector',
  imports: [HlmNativeSelectImports, NullableValue],
  host: { class: 'block' },
  template: `
    <ul class="flex flex-col gap-3">
      @for (task of tasks(); track task.id) {
        <li class="flex items-center justify-between gap-3 border-b pb-3 last:border-b-0 last:pb-0">
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium">{{ task.task }}</p>
            <p class="text-muted-foreground font-mono text-xs">
              {{ monthlyCostLabel() }}: {{ formatUsd(task.monthCostUsd) }} ·
              {{ unitCostLabel() }}:
              <au-nullable-value
                [value]="task.unitCostUsd"
                [digits]="4"
                [noDataLabel]="noDataLabel()"
              />
              @if (task.unpricedCalls > 0) {
                <span
                  class="bg-warning/10 text-warning ml-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs"
                >
                  {{ task.unpricedCalls }} {{ unpricedChipLabel() }}
                </span>
              }
            </p>
          </div>

          <hlm-native-select
            [value]="optionKey({ provider: task.provider, model: task.model })"
            (valueChange)="onValueChange(task.id, $event)"
          >
            @for (option of optionsFor(task); track optionKey(option)) {
              <option
                hlmNativeSelectOption
                [value]="optionKey(option)"
              >
                {{ option.provider }} · {{ option.model }}
              </option>
            }
          </hlm-native-select>
        </li>
      }
    </ul>
  `,
})
export class TaskModelSelector {
  readonly tasks = input.required<AiCostsTask[]>();
  readonly availableModels = input.required<AiCostsModelOption[]>();

  readonly monthlyCostLabel = input('Coste mensual');
  readonly unitCostLabel = input('Coste unitario');
  readonly unpricedChipLabel = input('sin tarifa');
  readonly noDataLabel = input('— sin dato');

  readonly modelSelected = output<TaskModelChange>();

  protected readonly optionKey = optionKey;

  private readonly _optionsByTaskId = computed(() => {
    const models = this.availableModels();
    return new Map(
      this.tasks().map((task) => [
        task.id,
        deriveAvailableModelOptions({ provider: task.provider, model: task.model }, models),
      ]),
    );
  });

  protected optionsFor(task: AiCostsTask): AiCostsModelOption[] {
    return this._optionsByTaskId().get(task.id) ?? [{ provider: task.provider, model: task.model }];
  }

  protected formatUsd(value: number): string {
    return `${formatEsNumber(value, 2)} €`;
  }

  protected onValueChange(id: string, value: string | undefined | null): void {
    if (!value) return;
    // Split on the FIRST "::" only (indexOf-based) — a naive `String.split('::')` would silently
    // mangle a model name that itself contains "::", producing more than two parts.
    const separatorIndex = value.indexOf('::');
    if (separatorIndex === -1) return;
    const provider = value.slice(0, separatorIndex);
    const model = value.slice(separatorIndex + 2);
    if (!provider || !model) return;
    this.modelSelected.emit({ id, provider, model });
  }
}
