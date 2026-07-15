/**
 * TDD spec for `TaskModelSelector`'s render layer (design D6, add-gap-finder-ai-costs-view, FR-27).
 * Pins the trivia-batch fix: the option key `${provider}::${model}` must be split on the FIRST
 * `::` only (`indexOf`-based) — a naive `String.split('::')` would silently drop/mangle a model
 * name that itself contains `::`, producing more than two parts.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { AiCostsTask } from '../../data-access/ai-costs.graphql';
import type { TaskModelChange } from './task-model-selector.flow';
import { TaskModelSelector } from './task-model-selector.component';

function task(overrides: Partial<AiCostsTask> = {}): AiCostsTask {
  return {
    id: 'cfg-1',
    task: 'narrative',
    provider: 'anthropic',
    model: 'claude-sonnet-4-5',
    monthCostUsd: 10,
    unitCostUsd: 1,
    unpricedCalls: 0,
    ...overrides,
  };
}

describe('TaskModelSelector', () => {
  let fixture: ComponentFixture<TaskModelSelector>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TaskModelSelector] });
    fixture = TestBed.createComponent(TaskModelSelector);
  });

  it('splits the option key on the FIRST "::" only — a model name containing "::" must not be truncated/mangled', () => {
    fixture.componentRef.setInput('tasks', [task({ id: 'cfg-1', provider: 'custom', model: 'weird::model::name' })]);
    fixture.componentRef.setInput('availableModels', [{ provider: 'custom', model: 'weird::model::name' }]);
    fixture.detectChanges();

    let emitted: TaskModelChange | undefined;
    fixture.componentInstance.modelSelected.subscribe((change) => (emitted = change));

    (fixture.componentInstance as unknown as { onValueChange: (id: string, value: string) => void }).onValueChange(
      'cfg-1',
      'custom::weird::model::name',
    );

    expect(emitted).toEqual({ id: 'cfg-1', provider: 'custom', model: 'weird::model::name' });
  });
});
