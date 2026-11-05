import { OverlayContainer } from '@angular/cdk/overlay';
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { StringList } from '@aurora';
import { TranslocoTestingModule, type Translation } from '@jsverse/transloco';
import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineOperatorValueKindEnum as ValueKind,
  AutomationRulesEngineFieldValueTypeEnum as ValueType,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import automationEn from '../../../../../../../../public/i18n/automation/en.json';
import rootEn from '../../../../../../../../public/i18n/en.json';
import type { DefinitionDraft, RulesEngineCatalog } from '../data-access';
import { RulesEngineDefinitionEditor } from './rules-engine-definition-editor.component';

const catalog: RulesEngineCatalog = {
  fields: [
    { id: 'f-code', code: 'CODE', label: 'Code', valueType: ValueType.TEXT },
    { id: 'f-note', code: 'NOTE', label: 'Note', valueType: ValueType.TEXT },
    { id: 'f-state', code: 'STATE', label: 'State', valueType: ValueType.OPTIONS },
    { id: 'f-urgent', code: 'IS_URGENT', label: 'Is urgent', valueType: ValueType.BOOLEAN },
  ],
  operators: [
    {
      id: 'o-eq',
      code: 'EQUALS',
      label: 'equals',
      valueKind: ValueKind.SINGLE,
      valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN'],
    },
    {
      id: 'o-exists',
      code: 'EXISTS',
      label: 'exists',
      valueKind: ValueKind.NONE,
      valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
    },
    {
      id: 'o-in',
      code: 'IN',
      label: 'is one of',
      valueKind: ValueKind.LIST,
      valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
    },
  ],
  actionTypes: [
    {
      id: 'a-hold',
      code: 'HOLD',
      label: 'Hold',
      parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
    },
    { id: 'a-fail', code: 'FAIL', label: 'Fail', parameters: null },
  ],
};

function persisted(): DefinitionDraft {
  return {
    id: 'd-1',
    entityId: 'e-1',
    name: 'Routing',
    description: 'Routes by code',
    columns: [
      {
        id: 'c-code',
        kind: ColumnKind.CONDITION,
        fieldId: 'f-code',
        operatorId: 'o-eq',
        actionTypeId: null,
        allowedValues: ['A-1', 'B-2'],
      },
      {
        id: 'c-note',
        kind: ColumnKind.CONDITION,
        fieldId: 'f-note',
        operatorId: 'o-eq',
        actionTypeId: null,
        allowedValues: null,
      },
      {
        id: 'c-hold',
        kind: ColumnKind.ACTION,
        fieldId: null,
        operatorId: null,
        actionTypeId: 'a-hold',
        allowedValues: null,
      },
    ],
    rows: [
      {
        id: 'r-1',
        isActive: true,
        isStopsEvaluation: false,
        cells: {
          'c-code': { value: 'A-1', values: null, parameters: null },
          'c-note': { value: 'x', values: null, parameters: null },
          'c-hold': { value: null, values: null, parameters: { days: 7 } },
        },
      },
      {
        id: 'r-2',
        isActive: false,
        isStopsEvaluation: false,
        cells: { 'c-code': { value: 'B-2', values: null, parameters: null } },
      },
    ],
  };
}

/** The persisted draft with its first condition turned into `CODE IN`, holding list cells. */
function withListColumn(): DefinitionDraft {
  const draft = persisted();

  draft.columns[0].operatorId = 'o-in';
  draft.rows[0].cells['c-code'] = { value: null, values: ['A-1', 'B-2'], parameters: null };
  draft.rows[1].cells['c-code'] = { value: null, values: ['B-2'], parameters: null };

  return draft;
}

interface Setup {
  fixture: ComponentFixture<RulesEngineDefinitionEditor>;
  saved: DefinitionDraft[];
  changed: DefinitionDraft[];
}

async function setup(
  inputs: {
    draft?: DefinitionDraft;
    canEditStructure?: boolean;
    canEditRows?: boolean;
    saving?: boolean;
  } = {},
): Promise<Setup> {
  TestBed.configureTestingModule({
    imports: [
      RulesEngineDefinitionEditor,
      TranslocoTestingModule.forRoot({
        langs: {
          en: rootEn as unknown as Translation,
          'automation/en': automationEn as unknown as Translation,
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });

  const fixture = TestBed.createComponent(RulesEngineDefinitionEditor);
  const state: Setup = { fixture, saved: [], changed: [] };

  fixture.componentRef.setInput('draft', inputs.draft ?? persisted());
  fixture.componentRef.setInput('catalog', catalog);
  fixture.componentRef.setInput('canEditStructure', inputs.canEditStructure ?? true);
  fixture.componentRef.setInput('canEditRows', inputs.canEditRows ?? true);
  fixture.componentRef.setInput('saving', inputs.saving ?? false);
  fixture.componentRef.setInput('loadOptions', () => of([]));
  fixture.componentInstance.save.subscribe((draft) => state.saved.push(draft));
  fixture.componentInstance.draftChange.subscribe((draft) => state.changed.push(draft));
  await settle(fixture);

  return state;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function root(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

/** The form control a visible or screen-reader label points at; `nth` picks among repeats. */
function byLabel<T extends HTMLElement = HTMLInputElement>(
  fixture: ComponentFixture<unknown>,
  text: string,
  nth = 0,
): T {
  const label = Array.from(root(fixture).querySelectorAll('label')).filter(
    (candidate) => candidate.textContent!.trim() === text,
  )[nth];

  expect(label, `label "${text}" #${nth}`).toBeDefined();

  return root(fixture).querySelector(`[id="${label.getAttribute('for')}"]`) as T;
}

/** The list dialog is portalled into the CDK overlay container, outside the fixture. */
function inDialog<T extends HTMLElement>(testId: string): T | null {
  return TestBed.inject(OverlayContainer)
    .getContainerElement()
    .querySelector<T>(`[data-testid="string-list-${testId}"]`);
}

function allInDialog(testId: string): HTMLElement[] {
  return Array.from(
    TestBed.inject(OverlayContainer)
      .getContainerElement()
      .querySelectorAll<HTMLElement>(`[data-testid="string-list-${testId}"]`),
  );
}

/** Opens the allowed-values dialog of the nth restricted column. */
async function openList(fixture: ComponentFixture<unknown>, nth = 0): Promise<void> {
  root(fixture).querySelectorAll<HTMLElement>('[data-testid="string-list-trigger"]')[nth].click();
  await settle(fixture);
}

async function submitInDialog(fixture: ComponentFixture<unknown>, text: string): Promise<void> {
  const input = inDialog<HTMLInputElement>('search')!;

  input.value = text;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await settle(fixture);
}

async function applyDialog(fixture: ComponentFixture<unknown>): Promise<void> {
  inDialog<HTMLButtonElement>('apply')!.click();
  await settle(fixture);
}

function button(fixture: ComponentFixture<unknown>, label: string): HTMLButtonElement {
  return root(fixture).querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;
}

function testButton(fixture: ComponentFixture<unknown>, id: string): HTMLButtonElement {
  return root(fixture).querySelector(`button[data-testid="${id}"]`) as HTMLButtonElement;
}

function typeInto(fixture: ComponentFixture<unknown>, input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

function typeIntoTextarea(
  fixture: ComponentFixture<unknown>,
  textarea: HTMLTextAreaElement,
  text: string,
): void {
  textarea.value = text;
  textarea.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

function choose(
  fixture: ComponentFixture<unknown>,
  select: HTMLSelectElement,
  value: string,
): void {
  select.value = value;
  select.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

function lastChange(state: Setup): DefinitionDraft {
  return state.changed.at(-1)!;
}

describe('RulesEngineDefinitionEditor', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('what it shows', () => {
    it('should show the name, the column pickers and the cells of every row', async () => {
      const { fixture } = await setup();

      expect(byLabel(fixture, 'Name').value).toBe('Routing');
      expect(
        byLabel<HTMLSelectElement>(fixture, 'Field', 0).selectedOptions[0].textContent,
      ).toContain('Code');
      expect(
        byLabel<HTMLSelectElement>(fixture, 'Operator', 1).selectedOptions[0].textContent,
      ).toContain('equals');
      expect(
        byLabel<HTMLSelectElement>(fixture, 'Action type', 0).selectedOptions[0].textContent,
      ).toContain('Hold');
      expect(byLabel(fixture, 'Row 1, Note equals').value).toBe('x');
      expect(byLabel(fixture, 'Row 1, Hold').value).toBe('7');
      expect(
        byLabel<HTMLSelectElement>(fixture, 'Row 2, Code equals').selectedOptions[0].textContent,
      ).toContain('B-2');
    });

    it('should offer only the vocabulary of the catalog', async () => {
      const { fixture } = await setup();
      const options = (select: HTMLSelectElement) =>
        Array.from(select.options).map((option) => option.textContent!.trim());

      expect(options(byLabel<HTMLSelectElement>(fixture, 'Field', 0))).toEqual([
        'Select...',
        'Code',
        'Note',
        'State',
        'Is urgent',
      ]);
      expect(options(byLabel<HTMLSelectElement>(fixture, 'Action type', 0))).toEqual([
        'Select...',
        'Hold',
        'Fail',
      ]);
    });

    it('should offer only the operators that accept the field of the column', async () => {
      const state = await setup();
      const options = (select: HTMLSelectElement) =>
        Array.from(select.options).map((option) => option.textContent!.trim());

      state.fixture.componentRef.setInput('catalog', {
        ...catalog,
        operators: [
          ...catalog.operators,
          {
            id: 'o-ne',
            code: 'NOT_EQUALS',
            label: 'differs',
            valueKind: ValueKind.SINGLE,
            valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN'],
          },
        ],
      });
      await settle(state.fixture);

      // A TEXT column offers every operator.
      expect(options(byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0))).toEqual([
        'Select...',
        'equals',
        'exists',
        'is one of',
        'differs',
      ]);

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Field', 0), 'f-urgent');

      expect(options(byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0))).toEqual([
        'Select...',
        'equals',
        'differs',
      ]);
    });

    it('should show the allowed values only for a free-value field compared to a value', async () => {
      const { fixture } = await setup();

      const lists = () => root(fixture).querySelectorAll('au-string-list');

      expect(root(fixture).textContent).toContain('A-1');
      expect(lists()).toHaveLength(2);

      // Column 0 becomes an operator without a value: its allowed values must disappear.
      choose(fixture, byLabel<HTMLSelectElement>(fixture, 'Operator', 0), 'o-exists');

      expect(lists()).toHaveLength(1);
    });

    it('should show the allowed values for a column whose operator takes a list', async () => {
      const { fixture } = await setup({ draft: withListColumn() });

      // Allowed values of both text columns, plus the list cell of each of the two rows.
      expect(root(fixture).querySelectorAll('au-string-list')).toHaveLength(4);

      choose(fixture, byLabel<HTMLSelectElement>(fixture, 'Operator', 0), 'o-exists');

      // Only the allowed values of the note column remain.
      expect(root(fixture).querySelectorAll('au-string-list')).toHaveLength(1);
    });
  });

  describe('saving', () => {
    it('should emit the draft once on Save', async () => {
      const state = await setup();

      testButton(state.fixture, 'save').click();

      expect(state.saved).toEqual([persisted()]);
    });

    it('should not emit while the draft has issues, and say what to review', async () => {
      const state = await setup();

      typeInto(state.fixture, byLabel(state.fixture, 'Name'), '');
      testButton(state.fixture, 'save').click();
      await settle(state.fixture);

      expect(state.saved).toEqual([]);
      expect(root(state.fixture).querySelector('[role="alert"]')!.textContent).toContain(
        'The name is required and can have up to 128 characters.',
      );
    });

    it('should keep an operator the new field does not accept, and not emit until it is changed', async () => {
      const state = await setup({ draft: withListColumn() });

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Field', 0), 'f-urgent');

      expect(lastChange(state).columns[0]).toMatchObject({
        fieldId: 'f-urgent',
        operatorId: 'o-in',
      });

      testButton(state.fixture, 'save').click();
      await settle(state.fixture);

      expect(state.saved).toEqual([]);
      expect(root(state.fixture).querySelector('[role="alert"]')!.textContent).toContain(
        'The operator does not accept the type of its field. Pick another operator.',
      );
      expect(
        byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0).getAttribute('aria-invalid'),
      ).toBe('true');

      const operatorSelect = byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0);
      const offered = Array.from(operatorSelect.options).map((option) => option.value);

      expect(operatorSelect.value).toBe('o-in');
      expect(offered).toContain('o-in');
      expect(offered).not.toContain('o-exists');

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0), 'o-eq');
      testButton(state.fixture, 'save').click();
      await settle(state.fixture);

      expect(state.saved).toHaveLength(1);
      expect(state.saved[0].columns[0]).toMatchObject({ fieldId: 'f-urgent', operatorId: 'o-eq' });
    });

    it('should place a cell issue at its row and column, and clear it once fixed', async () => {
      const state = await setup();

      typeInto(state.fixture, byLabel(state.fixture, 'Row 1, Note equals'), '');
      testButton(state.fixture, 'save').click();
      await settle(state.fixture);

      expect(root(state.fixture).querySelector('[role="alert"]')!.textContent).toContain(
        'Row 1, Note equals',
      );
      expect(byLabel(state.fixture, 'Row 1, Note equals').getAttribute('aria-invalid')).toBe(
        'true',
      );

      typeInto(state.fixture, byLabel(state.fixture, 'Row 1, Note equals'), 'fixed');
      await settle(state.fixture);

      expect(root(state.fixture).querySelector('[role="alert"]')).toBeNull();

      testButton(state.fixture, 'save').click();

      expect(state.saved).toHaveLength(1);
    });

    it('should not show issues before the first Save', async () => {
      const state = await setup();

      typeInto(state.fixture, byLabel(state.fixture, 'Name'), '');
      await settle(state.fixture);

      expect(root(state.fixture).querySelector('[role="alert"]')).toBeNull();
    });

    it('should block a second submission while saving', async () => {
      const state = await setup({ saving: true });

      expect(testButton(state.fixture, 'save').disabled).toBe(true);
      expect(testButton(state.fixture, 'save').textContent).toContain('Saving...');

      testButton(state.fixture, 'save').click();

      expect(state.saved).toEqual([]);
    });

    it('should start again from the persisted draft when the container sends a new one', async () => {
      const state = await setup();

      typeInto(state.fixture, byLabel(state.fixture, 'Name'), 'Edited');
      state.fixture.componentRef.setInput('draft', { ...persisted(), name: 'Persisted' });
      await settle(state.fixture);

      expect(byLabel(state.fixture, 'Name').value).toBe('Persisted');
    });
  });

  describe('editing the structure', () => {
    it('should show the description in a textarea and report an edit with its line breaks', async () => {
      const state = await setup();
      const textarea = byLabel<HTMLTextAreaElement>(state.fixture, 'Description');

      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea.value).toBe('Routes by code');

      typeIntoTextarea(state.fixture, textarea, 'Routes by code\nand region');

      expect(lastChange(state).description).toBe('Routes by code\nand region');

      testButton(state.fixture, 'save').click();

      expect(state.saved[0].description).toBe('Routes by code\nand region');
    });

    it('should report each edit with the name typed', async () => {
      const state = await setup();

      typeInto(state.fixture, byLabel(state.fixture, 'Name'), 'Renamed');

      expect(lastChange(state).name).toBe('Renamed');

      testButton(state.fixture, 'save').click();

      expect(state.saved[0].name).toBe('Renamed');
    });

    it('should add a column with a client id that has nothing picked yet', async () => {
      const state = await setup();

      testButton(state.fixture, 'add-condition').click();
      testButton(state.fixture, 'add-action').click();

      const columns = lastChange(state).columns;

      expect(columns).toHaveLength(5);
      // The new condition joins the conditions, before the existing action.
      expect(columns.map((column) => column.kind)).toEqual([
        ColumnKind.CONDITION,
        ColumnKind.CONDITION,
        ColumnKind.CONDITION,
        ColumnKind.ACTION,
        ColumnKind.ACTION,
      ]);
      expect(columns[2]).toMatchObject({
        kind: ColumnKind.CONDITION,
        fieldId: null,
        operatorId: null,
        allowedValues: null,
      });
      expect(columns[4]).toMatchObject({ kind: ColumnKind.ACTION, actionTypeId: null });
      expect(new Set(columns.map((column) => column.id)).size).toBe(5);
    });

    it('should drop a removed column together with its cells', async () => {
      const state = await setup();

      button(state.fixture, 'Remove column Note equals').click();

      const draft = lastChange(state);

      expect(draft.columns.map((column) => column.id)).toEqual(['c-code', 'c-hold']);
      expect(draft.rows.map((row) => Object.keys(row.cells))).toEqual([
        ['c-code', 'c-hold'],
        ['c-code'],
      ]);
    });

    it('should keep an added action after every condition', async () => {
      const state = await setup();

      testButton(state.fixture, 'add-action').click();

      const columns = lastChange(state).columns;

      expect(columns.slice(0, 2).map((column) => column.id)).toEqual(['c-code', 'c-note']);
      expect(columns.slice(2).map((column) => column.kind)).toEqual([
        ColumnKind.ACTION,
        ColumnKind.ACTION,
      ]);
    });

    it('should show conditions and actions in two sections with their own add button', async () => {
      const { fixture } = await setup();
      const sections = Array.from(root(fixture).querySelectorAll('section[data-section]'));

      expect(sections.map((section) => section.getAttribute('data-section'))).toEqual([
        'conditions',
        'actions',
      ]);
      expect(sections[0].querySelector('[data-testid="add-condition"]')).not.toBeNull();
      expect(sections[0].querySelector('[data-testid="add-action"]')).toBeNull();
      expect(sections[1].querySelector('[data-testid="add-action"]')).not.toBeNull();
      expect(sections[0].textContent).toContain('Code equals');
      expect(sections[0].textContent).not.toContain('Hold');
      expect(sections[1].textContent).toContain('Hold');
    });

    it('should reorder columns with the move buttons', async () => {
      const state = await setup();

      button(state.fixture, 'Move Code equals later').click();
      await settle(state.fixture);

      expect(lastChange(state).columns.map((column) => column.id)).toEqual([
        'c-note',
        'c-code',
        'c-hold',
      ]);

      // Each section is its own list: the first condition cannot move earlier and the last cannot
      // move later, and the only action cannot move at all (it never crosses into the conditions).
      expect(button(state.fixture, 'Move Note equals earlier').disabled).toBe(true);
      expect(button(state.fixture, 'Move Code equals later').disabled).toBe(true);
      expect(button(state.fixture, 'Move Hold earlier').disabled).toBe(true);
      expect(button(state.fixture, 'Move Hold later').disabled).toBe(true);
    });

    it('should reset the allowed values and the cells of a column whose field changes', async () => {
      const state = await setup();

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Field', 0), 'f-state');

      const draft = lastChange(state);

      expect(draft.columns[0]).toMatchObject({ fieldId: 'f-state', allowedValues: null });
      expect(draft.rows.every((row) => !('c-code' in row.cells))).toBe(true);
      expect(draft.rows[0].cells['c-note']).toBeDefined();
    });

    it('should keep the cells when only the operator changes within the same shape', async () => {
      const state = await setup();

      // Both operators of the catalog differ in shape, so add a value-taking one to compare.
      state.fixture.componentRef.setInput('catalog', {
        ...catalog,
        operators: [
          ...catalog.operators,
          {
            id: 'o-ne',
            code: 'NOT_EQUALS',
            label: 'differs',
            valueKind: ValueKind.SINGLE,
            valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN'],
          },
        ],
      });
      await settle(state.fixture);

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Operator', 1), 'o-ne');

      const draft = lastChange(state);

      expect(draft.columns[1].operatorId).toBe('o-ne');
      expect(draft.rows[0].cells['c-note']).toEqual({ value: 'x', values: null, parameters: null });
    });

    it('should reset the cells when the operator stops taking a value', async () => {
      const state = await setup();

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0), 'o-exists');

      const draft = lastChange(state);

      expect(draft.columns[0]).toMatchObject({ operatorId: 'o-exists', allowedValues: null });
      expect(draft.rows.every((row) => !('c-code' in row.cells))).toBe(true);
    });

    it('should empty the cells but keep the allowed values when the value kind goes from single to list', async () => {
      const state = await setup();

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0), 'o-in');

      const draft = lastChange(state);

      expect(draft.columns[0]).toMatchObject({
        operatorId: 'o-in',
        allowedValues: ['A-1', 'B-2'],
      });
      expect(draft.rows.every((row) => !('c-code' in row.cells))).toBe(true);
      expect(draft.rows[0].cells['c-note']).toBeDefined();
    });

    it('should empty the cells but keep the allowed values when the value kind goes from list to single', async () => {
      const state = await setup({ draft: withListColumn() });

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0), 'o-eq');

      const draft = lastChange(state);

      expect(draft.columns[0]).toMatchObject({
        operatorId: 'o-eq',
        allowedValues: ['A-1', 'B-2'],
      });
      expect(draft.rows.every((row) => !('c-code' in row.cells))).toBe(true);
    });

    it('should empty the cells and clear the allowed values when a list operator stops taking a value', async () => {
      const state = await setup({ draft: withListColumn() });

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0), 'o-exists');

      const draft = lastChange(state);

      expect(draft.columns[0]).toMatchObject({ operatorId: 'o-exists', allowedValues: null });
      expect(draft.rows.every((row) => !('c-code' in row.cells))).toBe(true);
    });

    it('should keep the cells when the operator changes to another one of the same value kind', async () => {
      const state = await setup({ draft: withListColumn() });

      state.fixture.componentRef.setInput('catalog', {
        ...catalog,
        operators: [
          ...catalog.operators,
          {
            id: 'o-nin',
            code: 'NOT_IN',
            label: 'is none of',
            valueKind: ValueKind.LIST,
            valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
          },
        ],
      });
      await settle(state.fixture);

      choose(state.fixture, byLabel<HTMLSelectElement>(state.fixture, 'Operator', 0), 'o-nin');

      const draft = lastChange(state);

      expect(draft.columns[0]).toMatchObject({
        operatorId: 'o-nin',
        allowedValues: ['A-1', 'B-2'],
      });
      expect(draft.rows[0].cells['c-code']).toEqual({
        value: null,
        values: ['A-1', 'B-2'],
        parameters: null,
      });
    });

    it('should set the allowed values and fall back to unrestricted when emptied', async () => {
      const state = await setup();

      await openList(state.fixture);
      await submitInDialog(state.fixture, 'C-3');
      await applyDialog(state.fixture);

      expect(lastChange(state).columns[0].allowedValues).toEqual(['A-1', 'B-2', 'C-3']);

      await openList(state.fixture);
      for (const value of ['A-1', 'B-2', 'C-3']) {
        const row = allInDialog('row').find((candidate) => candidate.dataset['value'] === value)!;

        (row.querySelector('[data-testid="string-list-remove"]') as HTMLElement).click();
        await settle(state.fixture);
      }
      await applyDialog(state.fixture);

      expect(lastChange(state).columns[0].allowedValues).toBeNull();
    });

    it('should keep a comma or semicolon inside one allowed value', async () => {
      const state = await setup();

      await openList(state.fixture);
      await submitInDialog(state.fixture, 'Smith, John');
      await applyDialog(state.fixture);

      expect(lastChange(state).columns[0].allowedValues).toEqual(['A-1', 'B-2', 'Smith, John']);
    });

    it('should still add one allowed value per line of a pasted multi-line text', async () => {
      const state = await setup();

      await openList(state.fixture);

      const event = new Event('paste', { bubbles: true, cancelable: true });

      Object.defineProperty(event, 'clipboardData', {
        value: { getData: () => 'C-3\nSmith, John' },
      });
      inDialog<HTMLInputElement>('search')!.dispatchEvent(event);
      await settle(state.fixture);
      await applyDialog(state.fixture);

      expect(lastChange(state).columns[0].allowedValues).toEqual([
        'A-1',
        'B-2',
        'C-3',
        'Smith, John',
      ]);
    });

    it('should reject a duplicate allowed value without changing the column', async () => {
      const state = await setup();
      const before = state.changed.length;

      await openList(state.fixture);
      await submitInDialog(state.fixture, 'A-1');

      expect(inDialog('error')!.textContent).toContain('«A-1» is already in the list.');
      expect(inDialog<HTMLButtonElement>('apply')!.disabled).toBe(true);
      expect(state.changed).toHaveLength(before);
    });

    it('should name the trigger through the visible label of the column', async () => {
      const { fixture } = await setup();
      const label = Array.from(root(fixture).querySelectorAll('label')).find(
        (candidate) => candidate.textContent!.trim() === 'Allowed values',
      )!;

      expect(
        root(fixture)
          .querySelector(`[id="${label.getAttribute('for')}"]`)!
          .getAttribute('data-testid'),
      ).toBe('string-list-trigger');
    });
  });

  describe('editing the rows', () => {
    it('should add an active row with no cells, with its own id', async () => {
      const state = await setup();

      testButton(state.fixture, 'add-row').click();

      const rows = lastChange(state).rows;

      expect(rows).toHaveLength(3);
      expect(rows[2]).toMatchObject({ isActive: true, isStopsEvaluation: false, cells: {} });
      expect(rows[2].id).not.toBe('');
    });

    it('should remove a row', async () => {
      const state = await setup();

      button(state.fixture, 'Remove row 1').click();

      expect(lastChange(state).rows.map((row) => row.id)).toEqual(['r-2']);
    });

    it('should toggle the active flag of one row', async () => {
      const state = await setup();

      (
        root(state.fixture).querySelector(
          '[role="switch"][aria-label="Row 2 is active"]',
        ) as HTMLElement
      ).click();

      expect(lastChange(state).rows.map((row) => row.isActive)).toEqual([true, true]);
    });

    it('should offer a stops-here switch per row, named by the row position, next to the active one', async () => {
      const { fixture } = await setup();
      const switches = Array.from(root(fixture).querySelectorAll('[role="switch"]')).map(
        (element) => element.getAttribute('aria-label'),
      );

      expect(switches.slice(0, 4)).toEqual([
        'Row 1 is active',
        'Row 1 stops here',
        'Row 2 is active',
        'Row 2 stops here',
      ]);
      expect(root(fixture).querySelector('thead')!.textContent).toContain('Stops here');
    });

    it('should toggle the stops-evaluation flag of one row only', async () => {
      const state = await setup();

      (
        root(state.fixture).querySelector(
          '[role="switch"][aria-label="Row 2 stops here"]',
        ) as HTMLElement
      ).click();

      const rows = lastChange(state).rows;

      expect(rows.map((row) => row.isStopsEvaluation)).toEqual([false, true]);
      expect(rows.map((row) => row.isActive)).toEqual([true, false]);
    });

    it('should write a typed cell into its row and column only', async () => {
      const state = await setup();

      typeInto(state.fixture, byLabel(state.fixture, 'Row 2, Note equals'), 'new');

      const draft = lastChange(state);

      expect(draft.rows[1].cells['c-note']).toEqual({
        value: 'new',
        values: null,
        parameters: null,
      });
      expect(draft.rows[0].cells['c-note']).toEqual({ value: 'x', values: null, parameters: null });
    });

    it('should delete the key of a cell that goes back to absent', async () => {
      const state = await setup();

      button(state.fixture, 'Clear Row 1, Note equals').click();

      expect('c-note' in lastChange(state).rows[0].cells).toBe(false);
    });

    it('should name a column with nothing picked by its kind', async () => {
      const { fixture } = await setup({ draft: { ...persisted(), rows: [] } });

      testButton(fixture, 'add-condition').click();
      testButton(fixture, 'add-action').click();
      await settle(fixture);

      expect(root(fixture).textContent).toContain('Incomplete condition');
      expect(root(fixture).textContent).toContain('Incomplete action');
      expect(root(fixture).textContent).not.toContain('Incomplete column');
    });

    it('should keep the structure and the rules in two separate blocks', async () => {
      const { fixture } = await setup();
      const blocks = Array.from(root(fixture).querySelectorAll('section[data-block]'));

      expect(blocks.map((block) => block.getAttribute('data-block'))).toEqual([
        'structure',
        'rules',
      ]);
      expect(blocks[0].querySelector('input')).not.toBeNull();
      expect(blocks[0].querySelector('[data-testid="add-row"]')).toBeNull();
      expect(blocks[1].querySelector('[data-testid="add-row"]')).not.toBeNull();
      expect(blocks[1].textContent).not.toContain('Allowed values');
    });

    it('should reorder rows with the move buttons, the order being part of the draft', async () => {
      const state = await setup();

      button(state.fixture, 'Move row 1 later').click();
      await settle(state.fixture);

      expect(lastChange(state).rows.map((row) => row.id)).toEqual(['r-2', 'r-1']);
      expect(button(state.fixture, 'Move row 1 earlier').disabled).toBe(true);
      expect(button(state.fixture, 'Move row 2 later').disabled).toBe(true);
    });

    it('should invite the user to add a column before composing rows', async () => {
      const { fixture } = await setup({ draft: { ...persisted(), columns: [], rows: [] } });

      expect(root(fixture).textContent).toContain(
        'Add a condition or an action column to start composing rows.',
      );
      expect(testButton(fixture, 'add-row')).toBeNull();
    });
  });

  describe('permissions', () => {
    it('should lock the structure controls and keep the row controls with only the rows permission', async () => {
      const { fixture } = await setup({ canEditStructure: false, canEditRows: true });

      expect(byLabel(fixture, 'Name').disabled).toBe(true);
      expect(byLabel<HTMLTextAreaElement>(fixture, 'Description').disabled).toBe(true);
      expect(byLabel<HTMLSelectElement>(fixture, 'Field', 0).disabled).toBe(true);
      expect(byLabel<HTMLSelectElement>(fixture, 'Operator', 0).disabled).toBe(true);
      expect(byLabel<HTMLSelectElement>(fixture, 'Action type', 0).disabled).toBe(true);
      expect(testButton(fixture, 'add-condition').disabled).toBe(true);
      expect(testButton(fixture, 'add-action').disabled).toBe(true);
      expect(button(fixture, 'Remove column Note equals').disabled).toBe(true);
      expect(button(fixture, 'Remove column Hold').disabled).toBe(true);
      expect(button(fixture, 'Move Code equals later').disabled).toBe(true);
      const list = fixture.debugElement.query(By.directive(StringList)).componentInstance;

      expect(list.disabled()).toBe(true);

      expect(byLabel(fixture, 'Row 1, Note equals').disabled).toBe(false);
      expect(testButton(fixture, 'add-row').disabled).toBe(false);
      expect(button(fixture, 'Remove row 1').disabled).toBe(false);
      expect(button(fixture, 'Move row 1 later').disabled).toBe(false);
      expect(testButton(fixture, 'save').disabled).toBe(false);
    });

    it('should lock the row controls and keep the structure controls with only the structure permission', async () => {
      const { fixture } = await setup({ canEditStructure: true, canEditRows: false });

      expect(byLabel(fixture, 'Name').disabled).toBe(false);
      expect(byLabel<HTMLTextAreaElement>(fixture, 'Description').disabled).toBe(false);
      expect(testButton(fixture, 'add-condition').disabled).toBe(false);
      expect(button(fixture, 'Remove column Note equals').disabled).toBe(false);

      expect(byLabel(fixture, 'Row 1, Note equals').disabled).toBe(true);
      expect(testButton(fixture, 'add-row').disabled).toBe(true);
      expect(button(fixture, 'Remove row 1').disabled).toBe(true);
      expect(button(fixture, 'Move row 1 later').disabled).toBe(true);
      expect(
        (
          root(fixture).querySelector(
            '[role="switch"][aria-label="Row 1 is active"]',
          ) as HTMLElement
        ).getAttribute('data-disabled'),
      ).not.toBeNull();
      expect(
        (
          root(fixture).querySelector(
            '[role="switch"][aria-label="Row 1 stops here"]',
          ) as HTMLElement
        ).getAttribute('data-disabled'),
      ).not.toBeNull();
    });

    it('should be read-only, with Save disabled, without either permission', async () => {
      const { fixture, saved } = await setup({ canEditStructure: false, canEditRows: false });

      expect(byLabel(fixture, 'Name').disabled).toBe(true);
      expect(byLabel(fixture, 'Row 1, Note equals').disabled).toBe(true);
      expect(testButton(fixture, 'save').disabled).toBe(true);

      testButton(fixture, 'save').click();

      expect(saved).toEqual([]);
    });
  });
});
