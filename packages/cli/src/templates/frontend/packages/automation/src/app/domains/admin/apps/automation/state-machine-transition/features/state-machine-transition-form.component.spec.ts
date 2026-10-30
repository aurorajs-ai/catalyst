/**
 * T-313: both ends of a transition must belong to its machine (the create and update-by-id
 * handlers reject anything else), so the state selectors offer only the selected machine's
 * states, and picking another machine drops the states that do not belong to it.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { SearchSelect } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  type AutomationStateMachineMachine,
  type AutomationStateMachineState,
  type AutomationStateMachineTransition,
} from '@src/src/app/aurora.types';
import { StateMachineTransitionFormComponent } from './state-machine-transition-form.component';

const MACHINES = [
  { id: 'machine-a', label: 'Invoice' },
  { id: 'machine-b', label: 'Order' },
] as AutomationStateMachineMachine[];

const STATES = [
  { id: 'a-draft', machineId: 'machine-a', name: 'Draft' },
  { id: 'a-approved', machineId: 'machine-a', name: 'Approved' },
  { id: 'b-open', machineId: 'machine-b', name: 'Open' },
] as AutomationStateMachineState[];

describe('StateMachineTransitionFormComponent — states of the selected machine (T-313)', () => {
  let fixture: ComponentFixture<StateMachineTransitionFormComponent>;

  async function render(
    mode: 'new' | 'edit',
    initial: AutomationStateMachineTransition | null,
  ): Promise<void> {
    TestBed.configureTestingModule({
      imports: [
        StateMachineTransitionFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(StateMachineTransitionFormComponent);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('initial', initial);
    fixture.componentRef.setInput('machineOptions', MACHINES);
    fixture.componentRef.setInput('fromStateOptions', STATES);
    fixture.componentRef.setInput('toStateOptions', STATES);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function searchSelect(inputId: string): SearchSelect {
    const match = fixture.debugElement
      .queryAll(By.directive(SearchSelect))
      .map((debugEl) => debugEl.componentInstance as SearchSelect)
      .find((instance) => instance.inputId() === inputId);
    if (!match) throw new Error(`no au-search-select with inputId ${inputId}`);
    return match;
  }

  function optionValues(inputId: string): string[] {
    return searchSelect(inputId)
      .options()
      .map((option) => option.value);
  }

  // Same two steps SearchSelect.onValueChange runs on a user pick.
  async function pickMachine(machineId: string): Promise<void> {
    const machine = searchSelect('machineId');
    machine.value.set(machineId);
    machine.selected.emit(machineId);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function pickState(inputId: string, stateId: string): Promise<void> {
    searchSelect(inputId).value.set(stateId);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('edit: the state selectors offer only the states of the transition machine', async () => {
    await render('edit', {
      id: 'transition-1',
      machineId: 'machine-a',
      fromStateId: 'a-draft',
      toStateId: 'a-approved',
      isAutomatic: false,
    } as AutomationStateMachineTransition);

    expect(optionValues('fromStateId')).toEqual(['a-draft', 'a-approved']);
    expect(optionValues('toStateId')).toEqual(['a-draft', 'a-approved']);
    expect(searchSelect('fromStateId').value()).toBe('a-draft');
    expect(searchSelect('toStateId').value()).toBe('a-approved');
  });

  it('new: with no machine selected, the state selectors offer nothing', async () => {
    await render('new', null);

    expect(optionValues('fromStateId')).toEqual([]);
    expect(optionValues('toStateId')).toEqual([]);
  });

  it('new: picking another machine narrows the options and clears the foreign states', async () => {
    await render('new', null);
    await pickMachine('machine-a');
    await pickState('fromStateId', 'a-draft');
    await pickState('toStateId', 'a-approved');

    await pickMachine('machine-b');

    expect(optionValues('fromStateId')).toEqual(['b-open']);
    expect(optionValues('toStateId')).toEqual(['b-open']);
    expect(searchSelect('fromStateId').value()).toBeNull();
    expect(searchSelect('toStateId').value()).toBeNull();
  });

  it('new: picking the same machine again keeps the selected states', async () => {
    await render('new', null);
    await pickMachine('machine-a');
    await pickState('fromStateId', 'a-draft');
    await pickState('toStateId', 'a-approved');

    await pickMachine('machine-a');

    expect(searchSelect('fromStateId').value()).toBe('a-draft');
    expect(searchSelect('toStateId').value()).toBe('a-approved');
  });
});
