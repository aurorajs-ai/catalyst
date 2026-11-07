import { CdkDropList } from '@angular/cdk/drag-drop';
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule, type Translation } from '@jsverse/transloco';
import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineOperatorValueKindEnum as ValueKind,
  AutomationRulesEngineFieldValueTypeEnum as ValueType,
} from '@src/src/app/aurora.types';
import automationEn from '../../../../../../../../public/i18n/automation/en.json';
import type { DefinitionDraft, OptionLabelLookup, RulesEngineCatalog } from '../data-access';
import { RulesEngineDefinitionTable } from './rules-engine-definition-table.component';

const catalog: RulesEngineCatalog = {
  fields: [
    { id: 'f-code', code: 'CODE', label: 'Code', valueType: ValueType.TEXT },
    { id: 'f-partner', code: 'PARTNER', label: 'Partner', valueType: ValueType.REFERENCE },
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
  ],
  actionTypes: [
    {
      id: 'a-hold',
      code: 'HOLD',
      label: 'Hold',
      parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
    },
  ],
};

const definition: DefinitionDraft = {
  id: 'd-1',
  entityId: 'e-1',
  name: 'Routing',
  description: 'Routes by code\nand region',
  columns: [
    {
      id: 'c-code',
      kind: ColumnKind.CONDITION,
      fieldId: 'f-code',
      operatorId: 'o-eq',
      actionTypeId: null,
      allowedValues: null,
    },
    {
      id: 'c-partner',
      kind: ColumnKind.CONDITION,
      fieldId: 'f-partner',
      operatorId: 'o-eq',
      actionTypeId: null,
      allowedValues: null,
    },
    {
      id: 'c-exists',
      kind: ColumnKind.CONDITION,
      fieldId: 'f-code',
      operatorId: 'o-exists',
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
      isStopsEvaluation: true,
      cells: {
        'c-code': { value: 'A-1', values: null, parameters: null },
        'c-partner': { value: 'P-1', values: null, parameters: null },
        'c-exists': { value: null, values: null, parameters: null },
        'c-hold': { value: null, values: null, parameters: { days: 7 } },
      },
    },
    {
      id: 'r-2',
      isActive: false,
      isStopsEvaluation: false,
      cells: { 'c-code': { value: 'B-2', values: null, parameters: null } },
    },
    { id: 'r-3', isActive: true, isStopsEvaluation: false, cells: {} },
  ],
};

interface Setup {
  fixture: ComponentFixture<RulesEngineDefinitionTable>;
  edits: number;
  removals: number;
  drops: { previousIndex: number; currentIndex: number }[];
  shifts: (-1 | 1)[];
}

async function setup(
  inputs: {
    definition?: DefinitionDraft;
    canEditStructure?: boolean;
    canEditRows?: boolean;
    labelOf?: OptionLabelLookup;
  } = {},
): Promise<Setup> {
  TestBed.configureTestingModule({
    imports: [
      RulesEngineDefinitionTable,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, 'automation/en': automationEn as unknown as Translation },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });

  const fixture = TestBed.createComponent(RulesEngineDefinitionTable);
  const state: Setup = { fixture, edits: 0, removals: 0, drops: [], shifts: [] };

  fixture.componentRef.setInput('definition', inputs.definition ?? definition);
  fixture.componentRef.setInput('catalog', catalog);
  fixture.componentRef.setInput('canEditStructure', inputs.canEditStructure ?? false);
  fixture.componentRef.setInput('canEditRows', inputs.canEditRows ?? false);

  if (inputs.labelOf) {
    fixture.componentRef.setInput('labelOf', inputs.labelOf);
  }

  fixture.componentInstance.edit.subscribe(() => state.edits++);
  fixture.componentInstance.remove.subscribe(() => state.removals++);
  fixture.componentInstance.rowDrop.subscribe((drop) => state.drops.push(drop));
  fixture.componentInstance.definitionShift.subscribe((step) => state.shifts.push(step));
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  return state;
}

function root(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function headers(fixture: ComponentFixture<unknown>): string[] {
  return Array.from(root(fixture).querySelectorAll('thead th')).map((th) =>
    th.textContent!.replace(/\s+/g, ' ').trim(),
  );
}

function bodyRows(fixture: ComponentFixture<unknown>): HTMLTableRowElement[] {
  return Array.from(root(fixture).querySelectorAll('tbody tr'));
}

function cellsOf(row: HTMLTableRowElement): string[] {
  return Array.from(row.querySelectorAll('td')).map((td) =>
    td.textContent!.replace(/\s+/g, ' ').trim(),
  );
}

function rowHandles(fixture: ComponentFixture<unknown>): HTMLButtonElement[] {
  return Array.from(root(fixture).querySelectorAll('tbody button[cdkDragHandle]'));
}

function definitionHandle(fixture: ComponentFixture<unknown>): HTMLButtonElement | null {
  return root(fixture).querySelector('[data-testid="definition-handle"]');
}

function press(element: HTMLElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, cancelable: true });

  element.dispatchEvent(event);

  return event;
}

describe('RulesEngineDefinitionTable', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('should show the description to a reader with no permission, keeping its line breaks', async () => {
    const { fixture } = await setup({ canEditStructure: false, canEditRows: false });
    const description = root(fixture).querySelector<HTMLElement>(
      '[data-testid="definition-description"]',
    )!;

    expect(description.textContent).toBe('Routes by code\nand region');
    // The stylesheet is not loaded under test: the class is what keeps the line breaks.
    expect(description.classList.contains('whitespace-pre-line')).toBe(true);
  });

  it('should render no description block when the description is empty', async () => {
    const { fixture } = await setup({ definition: { ...definition, description: '  ' } });

    expect(root(fixture).querySelector('[data-testid="definition-description"]')).toBeNull();
  });

  it('should show the name and one header per column with its label, plus the action badge', async () => {
    const { fixture } = await setup({ canEditRows: true });

    expect(root(fixture).querySelector('h2')!.textContent).toContain('Routing');
    expect(headers(fixture)).toEqual([
      'Reorder',
      'Code equals',
      'Partner equals',
      'Code exists',
      'Hold Action',
      'Status',
    ]);
  });

  it('should list conditions before actions and mark where the actions start', async () => {
    const [code, partner, exists, hold] = definition.columns;
    const { fixture } = await setup({
      definition: { ...definition, columns: [code, hold, partner, exists] },
    });

    expect(headers(fixture)).toEqual([
      'Code equals',
      'Partner equals',
      'Code exists',
      'Hold Action',
      'Status',
    ]);
    expect(
      Array.from(root(fixture).querySelectorAll('thead th[data-group-start]')).map((th) =>
        th.textContent!.replace(/\s+/g, ' ').trim(),
      ),
    ).toEqual(['Hold Action']);
    expect(cellsOf(bodyRows(fixture)[0])[3]).toContain('Days: 7');
  });

  it('should name a definition with no name and a column with nothing picked yet', async () => {
    const { fixture } = await setup({
      definition: {
        ...definition,
        name: '',
        columns: [{ ...definition.columns[0], operatorId: null }],
        rows: [],
      },
    });

    expect(root(fixture).querySelector('h2')!.textContent).toContain('Untitled definition');
    expect(headers(fixture)[0]).toBe('Incomplete condition');
  });

  it('should show each cell as text, resolving stored codes to their labels', async () => {
    const labelOf: OptionLabelLookup = (code) => (code === 'P-1' ? 'Acme Ltd' : undefined);
    const { fixture } = await setup({ labelOf });

    const [first] = bodyRows(fixture);

    expect(cellsOf(first).slice(0, 4)).toEqual(['A-1', 'Acme Ltd', '✓', 'Days: 7']);
  });

  it('should name an absent condition "Any value" and an absent action "No action"', async () => {
    const { fixture } = await setup();

    const [, second] = bodyRows(fixture);

    expect(cellsOf(second).slice(0, 4)).toEqual(['B-2', 'Any value', 'Any value', 'No action']);
  });

  it('should mark an inactive row and only that row', async () => {
    const { fixture } = await setup();
    const rows = bodyRows(fixture);

    expect(rows.map((row) => row.hasAttribute('data-inactive'))).toEqual([false, true, false]);
    expect(rows.map((row) => cellsOf(row).at(-1))).toEqual(['Stops here', 'Inactive', '']);
  });

  it('should badge a row that stops the evaluation and only that row', async () => {
    const { fixture } = await setup();
    const badges = bodyRows(fixture).map((row) => cellsOf(row).at(-1)!.includes('Stops here'));

    expect(badges).toEqual([true, false, false]);
  });

  it('should say so when the definition has no rows', async () => {
    const { fixture } = await setup({ definition: { ...definition, rows: [] } });

    expect(bodyRows(fixture)).toHaveLength(1);
    expect(root(fixture).querySelector('tbody')!.textContent).toContain(
      'This definition has no rows yet.',
    );
  });

  describe('drag handles', () => {
    it('should give each row a labelled handle only with the rows permission', async () => {
      const allowed = await setup({ canEditRows: true });
      const handles = rowHandles(allowed.fixture);

      expect(handles).toHaveLength(3);
      expect(handles[1].getAttribute('aria-label')).toContain('Reorder row 2');
      expect(
        allowed.fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList)
          .disabled,
      ).toBe(false);

      TestBed.resetTestingModule();
      const denied = await setup({ canEditRows: false });

      expect(rowHandles(denied.fixture)).toHaveLength(0);
      expect(headers(denied.fixture)[0]).not.toBe('Reorder');
      expect(
        denied.fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList)
          .disabled,
      ).toBe(true);
    });

    it('should give the definition a labelled handle only with the structure permission', async () => {
      const allowed = await setup({ canEditStructure: true });

      expect(definitionHandle(allowed.fixture)!.getAttribute('aria-label')).toContain(
        'Reorder Routing',
      );

      TestBed.resetTestingModule();
      const denied = await setup({ canEditStructure: false });

      expect(definitionHandle(denied.fixture)).toBeNull();
    });

    it('should expose a finished row drag with its indexes and ignore a drop in place', async () => {
      const { fixture, drops } = await setup({ canEditRows: true });
      const dropList = fixture.debugElement.query(By.directive(CdkDropList));

      dropList.triggerEventHandler('cdkDropListDropped', { previousIndex: 0, currentIndex: 2 });
      dropList.triggerEventHandler('cdkDropListDropped', { previousIndex: 1, currentIndex: 1 });

      expect(drops).toEqual([{ previousIndex: 0, currentIndex: 2 }]);
    });

    it('should move a row with the arrow keys on its handle, never past either end', async () => {
      const { fixture, drops } = await setup({ canEditRows: true });
      const handles = rowHandles(fixture);

      const down = press(handles[0], 'ArrowDown');
      press(handles[1], 'ArrowUp');
      press(handles[0], 'ArrowUp');
      press(handles[2], 'ArrowDown');
      press(handles[0], 'Enter');

      expect(down.defaultPrevented).toBe(true);
      expect(drops).toEqual([
        { previousIndex: 0, currentIndex: 1 },
        { previousIndex: 1, currentIndex: 0 },
      ]);
    });

    it('should ask the container to shift the definition with the arrow keys on its handle', async () => {
      const { fixture, shifts } = await setup({ canEditStructure: true });

      press(definitionHandle(fixture)!, 'ArrowUp');
      press(definitionHandle(fixture)!, 'ArrowDown');
      press(definitionHandle(fixture)!, 'ArrowLeft');

      expect(shifts).toEqual([-1, 1]);
    });
  });

  describe('actions', () => {
    it('should always offer to edit, naming the definition', async () => {
      const state = await setup();
      const button = root(state.fixture).querySelector(
        'button[aria-label="Edit Routing"]',
      ) as HTMLButtonElement;

      button.click();

      expect(state.edits).toBe(1);
    });

    it('should offer to remove only with the structure permission', async () => {
      const denied = await setup();

      expect(root(denied.fixture).querySelector('button[aria-label="Remove Routing"]')).toBeNull();

      TestBed.resetTestingModule();
      const allowed = await setup({ canEditStructure: true });

      (
        root(allowed.fixture).querySelector(
          'button[aria-label="Remove Routing"]',
        ) as HTMLButtonElement
      ).click();

      expect(allowed.removals).toBe(1);
    });
  });
});
