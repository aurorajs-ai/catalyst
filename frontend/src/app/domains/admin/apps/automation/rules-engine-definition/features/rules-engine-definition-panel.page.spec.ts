import { CdkDropList } from '@angular/cdk/drag-drop';
import '@angular/compiler';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { CurrentAccountService } from '@aurora';
import { TranslocoTestingModule, type Translation } from '@jsverse/transloco';
import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineFieldValueTypeEnum as ValueType,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import type { DocumentNode, OperationDefinitionNode } from 'graphql';
import { Subject, of, throwError, type Observable } from 'rxjs';
import automationEn from '../../../../../../../../public/i18n/automation/en.json';
import globalEn from '../../../../../../../../public/i18n/en.json';
import { RulesEngineDefinitionEditor } from '../ui/rules-engine-definition-editor.component';
import { RulesEngineDefinitionTable } from '../ui/rules-engine-definition-table.component';
import RulesEngineDefinitionPanelPage from './rules-engine-definition-panel.page';

const STRUCTURE = 'automation.rulesEngineDefinition.update';
const ROWS = 'automation.rulesEngineDefinitionRow.update';

const entities = [
  { id: 'e-1', rowId: 1, entityType: 'FixtureStatefulItem', label: 'Stateful item' },
  { id: 'e-2', rowId: 2, entityType: 'FixtureOther', label: 'Other entity' },
];

const fields = [
  { id: 'f-code', entityId: 'e-1', code: 'CODE', label: 'Code', valueType: ValueType.TEXT },
  { id: 'f-other', entityId: 'e-2', code: 'OTHER', label: 'Other', valueType: ValueType.TEXT },
];

const operators = [{ id: 'o-eq', code: 'EQUALS', label: 'equals', requiresValue: true }];

const actionTypes = [
  {
    id: 'a-hold',
    entityId: 'e-1',
    code: 'HOLD',
    label: 'Hold',
    parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
  },
];

function row(id: string, sort: number, code: string) {
  return {
    id,
    sort,
    isActive: true,
    cells: [
      { id: `${id}-code`, columnId: 'c-code', value: code, parameters: null },
      { id: `${id}-hold`, columnId: 'c-hold', value: null, parameters: { days: 3 } },
    ],
  };
}

function serverDefinitions() {
  return [
    {
      id: 'd-1',
      entityId: 'e-1',
      name: 'Routing',
      sort: 0,
      columns: [
        {
          id: 'c-code',
          kind: ColumnKind.CONDITION,
          sort: 0,
          fieldId: 'f-code',
          operatorId: 'o-eq',
          actionTypeId: null,
          allowedValues: null,
        },
        {
          id: 'c-hold',
          kind: ColumnKind.ACTION,
          sort: 1,
          fieldId: null,
          operatorId: null,
          actionTypeId: 'a-hold',
          allowedValues: null,
        },
      ],
      rows: [row('r-1', 0, 'AAA'), row('r-2', 1, 'BBB'), row('r-3', 2, 'CCC')],
    },
    { id: 'd-2', entityId: 'e-1', name: 'Second', sort: 1, columns: [], rows: [] },
    { id: 'd-9', entityId: 'e-2', name: 'Other rule', sort: 0, columns: [], rows: [] },
  ];
}

interface SavePayload {
  id: string;
  entityId: string;
  name: string;
  columns: { id: string; kind: string; fieldId?: string; operatorId?: string }[];
  rows: { id: string; isActive: boolean }[];
}

/** What the server would answer to a save: the payload as persisted entities. */
function echoSaved(payload: SavePayload) {
  return {
    id: payload.id,
    entityId: payload.entityId,
    name: payload.name,
    sort: 7,
    columns: payload.columns.map((column, sort) => ({
      allowedValues: null,
      fieldId: null,
      operatorId: null,
      actionTypeId: null,
      ...column,
      sort,
    })),
    rows: payload.rows.map((saved, sort) => ({ ...saved, sort, cells: [] })),
  };
}

/** The variables the panel's operations carry; `any` because the fake only reads them. */
interface Variables {
  query?: any;
  payload?: any;
  id?: any;
}

type Handler = (variables: Variables) => Observable<unknown>;

function operationName(document: DocumentNode): string {
  const operation = document.definitions.find(
    (definition): definition is OperationDefinitionNode =>
      definition.kind === 'OperationDefinition',
  );

  return operation!.name!.value;
}

/** An Apollo that answers by operation name; `overrides` change one answer per test. */
function createBackend() {
  const calls: { name: string; variables: Variables }[] = [];
  const overrides: Record<string, Handler> = {};
  const defaults: Record<string, Handler> = {
    AutomationGetRulesEngineFields: ({ query }) =>
      of({
        data: { objects: fields.filter((field) => field.entityId === query.where.entityId.eq) },
      }),
    AutomationGetRulesEngineOperators: () => of({ data: { objects: operators } }),
    AutomationGetRulesEngineActionTypes: ({ query }) =>
      of({
        data: {
          objects: actionTypes.filter((type) => type.entityId === query.where.entityId.eq),
        },
      }),
    AutomationGetRulesEngineDefinitionsForPanel: ({ query }) =>
      of({
        data: {
          objects: serverDefinitions().filter(
            (definition) => definition.entityId === query.where.entityId.eq,
          ),
        },
      }),
    AutomationSaveRulesEngineDefinition: ({ payload }) =>
      of({ data: { automationSaveRulesEngineDefinition: echoSaved(payload as SavePayload) } }),
    AutomationDeleteRulesEngineDefinitionForPanel: ({ id }) =>
      of({ data: { automationDeleteRulesEngineDefinitionById: { id } } }),
    AutomationReorderRulesEngineDefinition: () =>
      of({ data: { automationReorderRulesEngineDefinition: true } }),
    AutomationReorderRulesEngineDefinitionRow: () =>
      of({ data: { automationReorderRulesEngineDefinitionRow: true } }),
    AutomationGetOptionsRulesEngineEntity: () =>
      of({ data: { automationGetOptionsRulesEngineEntity: [] } }),
  };
  const respond = (document: DocumentNode, variables: Variables) => {
    const name = operationName(document);

    calls.push({ name, variables });

    return (overrides[name] ?? defaults[name])(variables);
  };

  return {
    overrides,
    callsOf: (name: string) => calls.filter((call) => call.name === name),
    apollo: {
      query: ({ query, variables }: { query: DocumentNode; variables: Variables }) =>
        respond(query, variables),
      mutate: ({ mutation, variables }: { mutation: DocumentNode; variables: Variables }) =>
        respond(mutation, variables),
    },
  };
}

interface Setup {
  fixture: ComponentFixture<RulesEngineDefinitionPanelPage>;
  backend: ReturnType<typeof createBackend>;
  permissions: ReturnType<typeof signal<string[]>>;
}

async function setup(
  options: { permissions?: string[]; overrides?: Record<string, Handler> } = {},
): Promise<Setup> {
  const backend = createBackend();
  const permissions = signal(options.permissions ?? [STRUCTURE, ROWS]);

  Object.assign(backend.overrides, options.overrides);
  TestBed.configureTestingModule({
    imports: [
      RulesEngineDefinitionPanelPage,
      TranslocoTestingModule.forRoot({
        langs: {
          en: globalEn as unknown as Translation,
          'automation/en': automationEn as unknown as Translation,
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [
      { provide: Apollo, useValue: backend.apollo },
      {
        provide: CurrentAccountService,
        useValue: { hasPermission: (permission: string) => permissions().includes(permission) },
      },
      { provide: ActivatedRoute, useValue: { snapshot: { data: { entities } } } },
    ],
  });

  const fixture = TestBed.createComponent(RulesEngineDefinitionPanelPage);

  await settle(fixture);

  return { fixture, backend, permissions };
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function root(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function definitionNames(fixture: ComponentFixture<unknown>): string[] {
  return Array.from(
    root(fixture).querySelectorAll('automation-rules-engine-definition-table h2'),
  ).map((heading) => heading.textContent!.trim());
}

function rowTexts(fixture: ComponentFixture<unknown>, definitionIndex: number): string[] {
  const table = root(fixture).querySelectorAll('automation-rules-engine-definition-table')[
    definitionIndex
  ];

  return Array.from(table.querySelectorAll('tbody tr')).map((tableRow) =>
    tableRow.textContent!.replace(/\s+/g, ' ').trim(),
  );
}

function button(fixture: ComponentFixture<unknown>, label: string): HTMLButtonElement | null {
  return root(fixture).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
}

function byLabel(fixture: ComponentFixture<unknown>, text: string): HTMLInputElement {
  const label = Array.from(root(fixture).querySelectorAll('label')).find(
    (candidate) => candidate.textContent!.trim() === text,
  );

  expect(label, `label "${text}"`).toBeDefined();

  return root(fixture).querySelector<HTMLInputElement>(`#${label!.getAttribute('for')}`)!;
}

async function typeName(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
  const input = byLabel(fixture, 'Name');

  input.value = name;
  input.dispatchEvent(new Event('input'));
  await settle(fixture);
}

async function clickByTestId(fixture: ComponentFixture<unknown>, testId: string): Promise<void> {
  root(fixture).querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.click();
  await settle(fixture);
}

async function openEditor(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
  button(fixture, `Edit ${name}`)!.click();
  await settle(fixture);
}

function dialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-slot="alert-dialog-content"]');
}

async function pressInDialog(fixture: ComponentFixture<unknown>, text: string): Promise<void> {
  const target = Array.from(dialog()!.querySelectorAll('button')).find(
    (candidate) => candidate.textContent!.trim() === text,
  );

  expect(target, `dialog button "${text}"`).toBeDefined();
  target!.click();
  await settle(fixture);
}

function tableOf(fixture: ComponentFixture<unknown>, index: number) {
  return fixture.debugElement.queryAll(By.directive(RulesEngineDefinitionTable))[index];
}

describe('RulesEngineDefinitionPanelPage', () => {
  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((container) => container.remove());
  });

  describe('entity selection', () => {
    it('loads only the vocabulary and the definitions of the chosen entity', async () => {
      const { fixture, backend } = await setup();

      expect(
        backend.callsOf('AutomationGetRulesEngineDefinitionsForPanel')[0].variables.query.where,
      ).toEqual({
        entityId: { eq: 'e-1' },
      });
      expect(backend.callsOf('AutomationGetRulesEngineFields')[0].variables.query.where).toEqual({
        entityId: { eq: 'e-1' },
      });
      expect(definitionNames(fixture)).toEqual(['Routing', 'Second']);

      const select = byLabel(fixture, 'Entity') as unknown as HTMLSelectElement;

      select.value = 'e-2';
      select.dispatchEvent(new Event('change'));
      await settle(fixture);

      expect(
        backend.callsOf('AutomationGetRulesEngineDefinitionsForPanel')[1].variables.query.where,
      ).toEqual({
        entityId: { eq: 'e-2' },
      });
      expect(definitionNames(fixture)).toEqual(['Other rule']);
    });

    it('renders each definition as a compact table with its rows in order', async () => {
      const { fixture } = await setup();

      expect(rowTexts(fixture, 0)).toEqual([
        expect.stringContaining('AAA'),
        expect.stringContaining('BBB'),
        expect.stringContaining('CCC'),
      ]);
    });
  });

  describe('save', () => {
    it('sends one mutation with the whole definition and blocks a second submission', async () => {
      const pending = new Subject<unknown>();
      const { fixture, backend } = await setup({
        overrides: { AutomationSaveRulesEngineDefinition: () => pending },
      });

      await openEditor(fixture, 'Routing');
      await typeName(fixture, 'Routing v2');
      await clickByTestId(fixture, 'save');

      const editor = fixture.debugElement.query(By.directive(RulesEngineDefinitionEditor));
      const save = root(fixture).querySelector<HTMLButtonElement>('[data-testid="save"]')!;

      expect(save.disabled).toBe(true);

      // The editor disables its own button; the container must hold the line on its own too.
      editor.triggerEventHandler('save', editor.componentInstance.draft());
      await settle(fixture);

      const calls = backend.callsOf('AutomationSaveRulesEngineDefinition');

      expect(calls).toHaveLength(1);
      expect(calls[0].variables.payload).toMatchObject({
        id: 'd-1',
        entityId: 'e-1',
        name: 'Routing v2',
      });
      expect(calls[0].variables.payload.rows.map((saved: { id: string }) => saved.id)).toEqual([
        'r-1',
        'r-2',
        'r-3',
      ]);

      pending.next({
        data: { automationSaveRulesEngineDefinition: echoSaved(calls[0].variables.payload) },
      });
      pending.complete();
      await settle(fixture);

      expect(definitionNames(fixture)).toEqual(['Routing v2', 'Second']);
      expect(root(fixture).querySelector<HTMLButtonElement>('[data-testid="save"]')!.disabled).toBe(
        false,
      );
    });

    it('keeps the edits and the persisted list when the server rejects the save', async () => {
      const { fixture, backend } = await setup({
        overrides: {
          AutomationSaveRulesEngineDefinition: () => throwError(() => new Error('rejected')),
        },
      });

      await openEditor(fixture, 'Routing');
      await typeName(fixture, 'Routing v2');
      await clickByTestId(fixture, 'save');

      expect(backend.callsOf('AutomationSaveRulesEngineDefinition')).toHaveLength(1);
      expect(byLabel(fixture, 'Name').value).toBe('Routing v2');
      expect(definitionNames(fixture)).toEqual(['Routing', 'Second']);
      expect(root(fixture).querySelector<HTMLButtonElement>('[data-testid="save"]')!.disabled).toBe(
        false,
      );
      // The edits still count as unsaved.
      void fixture.componentInstance.canLeave();
      await settle(fixture);
      expect(dialog()).not.toBeNull();
    });

    it('creates a new definition for the chosen entity under a client-generated id', async () => {
      const { fixture, backend } = await setup();

      await clickByTestId(fixture, 'new-definition');
      await typeName(fixture, 'Brand new');
      await clickByTestId(fixture, 'save');

      const payload = backend.callsOf('AutomationSaveRulesEngineDefinition')[0].variables.payload;

      expect(payload).toMatchObject({ entityId: 'e-1', name: 'Brand new', columns: [], rows: [] });
      expect(payload.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(definitionNames(fixture)).toEqual(['Routing', 'Second', 'Brand new']);
    });
  });

  describe('reorder by dragging', () => {
    function definitionsList(fixture: ComponentFixture<unknown>) {
      return fixture.debugElement.queryAll(By.directive(CdkDropList))[0];
    }

    it('persists a definition drop with the full ordered list', async () => {
      const { fixture, backend } = await setup();

      definitionsList(fixture).triggerEventHandler('cdkDropListDropped', {
        previousIndex: 1,
        currentIndex: 0,
      });
      await settle(fixture);

      expect(
        backend.callsOf('AutomationReorderRulesEngineDefinition')[0].variables.payload,
      ).toEqual({
        entityId: 'e-1',
        definitionIds: ['d-2', 'd-1'],
      });
      expect(definitionNames(fixture)).toEqual(['Second', 'Routing']);
    });

    it('persists a keyboard move of a definition the same way', async () => {
      const { fixture, backend } = await setup();

      tableOf(fixture, 0).triggerEventHandler('definitionShift', 1);
      await settle(fixture);

      expect(
        backend.callsOf('AutomationReorderRulesEngineDefinition')[0].variables.payload,
      ).toEqual({
        entityId: 'e-1',
        definitionIds: ['d-2', 'd-1'],
      });
    });

    it('restores the definition order when the reorder is rejected', async () => {
      const { fixture } = await setup({
        overrides: {
          AutomationReorderRulesEngineDefinition: () => throwError(() => new Error('rejected')),
        },
      });

      definitionsList(fixture).triggerEventHandler('cdkDropListDropped', {
        previousIndex: 1,
        currentIndex: 0,
      });
      await settle(fixture);

      expect(definitionNames(fixture)).toEqual(['Routing', 'Second']);
    });

    it('persists a row drop with the full list of row ids of that definition', async () => {
      const { fixture, backend } = await setup();

      tableOf(fixture, 0).triggerEventHandler('rowDrop', { previousIndex: 0, currentIndex: 2 });
      await settle(fixture);

      expect(
        backend.callsOf('AutomationReorderRulesEngineDefinitionRow')[0].variables.payload,
      ).toEqual({
        definitionId: 'd-1',
        rowIds: ['r-2', 'r-3', 'r-1'],
      });
      expect(rowTexts(fixture, 0).map((text) => text.match(/AAA|BBB|CCC/)![0])).toEqual([
        'BBB',
        'CCC',
        'AAA',
      ]);
    });

    it('restores the rows when the row reorder is rejected', async () => {
      const { fixture } = await setup({
        overrides: {
          AutomationReorderRulesEngineDefinitionRow: () => throwError(() => new Error('rejected')),
        },
      });

      tableOf(fixture, 0).triggerEventHandler('rowDrop', { previousIndex: 0, currentIndex: 2 });
      await settle(fixture);

      expect(rowTexts(fixture, 0).map((text) => text.match(/AAA|BBB|CCC/)![0])).toEqual([
        'AAA',
        'BBB',
        'CCC',
      ]);
    });
  });

  describe('unsaved changes', () => {
    it('lets the user leave without asking while nothing changed', async () => {
      const { fixture } = await setup();

      await openEditor(fixture, 'Routing');

      expect(await fixture.componentInstance.canLeave()).toBe(true);
      expect(dialog()).toBeNull();
    });

    it('asks before leaving with unsaved edits and honors both answers', async () => {
      const { fixture } = await setup();

      await openEditor(fixture, 'Routing');
      await typeName(fixture, 'Routing v2');

      const stay = fixture.componentInstance.canLeave();

      await settle(fixture);
      expect(dialog()).not.toBeNull();
      await pressInDialog(fixture, 'Keep editing');
      expect(await stay).toBe(false);

      const leave = fixture.componentInstance.canLeave();

      await settle(fixture);
      await pressInDialog(fixture, 'Discard changes');
      expect(await leave).toBe(true);
    });

    it('asks before another definition replaces the edited one', async () => {
      const { fixture } = await setup();

      await openEditor(fixture, 'Routing');
      await typeName(fixture, 'Routing v2');
      await openEditor(fixture, 'Second');

      expect(dialog()).not.toBeNull();
      await pressInDialog(fixture, 'Keep editing');
      expect(byLabel(fixture, 'Name').value).toBe('Routing v2');

      await openEditor(fixture, 'Second');
      await pressInDialog(fixture, 'Discard changes');
      expect(byLabel(fixture, 'Name').value).toBe('Second');
    });
  });

  describe('delete', () => {
    it('deletes a definition only after the user confirms', async () => {
      const { fixture, backend } = await setup();

      button(fixture, 'Remove Second')!.click();
      await settle(fixture);
      await pressInDialog(fixture, 'Cancel');

      expect(backend.callsOf('AutomationDeleteRulesEngineDefinitionForPanel')).toHaveLength(0);

      button(fixture, 'Remove Second')!.click();
      await settle(fixture);
      await pressInDialog(fixture, 'Delete');

      expect(backend.callsOf('AutomationDeleteRulesEngineDefinitionForPanel')[0].variables).toEqual(
        {
          id: 'd-2',
        },
      );
      expect(definitionNames(fixture)).toEqual(['Routing']);
    });
  });

  describe('option labels in the table', () => {
    const partnerField = {
      id: 'f-partner',
      entityId: 'e-1',
      code: 'PARTNER',
      label: 'Partner',
      valueType: ValueType.REFERENCE,
    };

    function partnerDefinition() {
      const cell = (rowId: string, value: string) => ({
        id: `${rowId}-c`,
        columnId: 'c-partner',
        value,
        parameters: null,
      });

      return {
        id: 'd-5',
        entityId: 'e-1',
        name: 'Partners',
        sort: 0,
        columns: [
          {
            id: 'c-partner',
            kind: ColumnKind.CONDITION,
            sort: 0,
            fieldId: 'f-partner',
            operatorId: 'o-eq',
            actionTypeId: null,
            allowedValues: null,
          },
        ],
        rows: [
          { id: 'p-1', sort: 0, isActive: true, cells: [cell('p-1', 'P-1')] },
          { id: 'p-2', sort: 1, isActive: true, cells: [cell('p-2', 'P-2')] },
          { id: 'p-3', sort: 2, isActive: true, cells: [cell('p-3', 'P-1')] },
        ],
      };
    }

    function partnerOverrides(options: Handler): Record<string, Handler> {
      return {
        AutomationGetRulesEngineFields: () => of({ data: { objects: [partnerField] } }),
        AutomationGetRulesEngineDefinitionsForPanel: () =>
          of({ data: { objects: [partnerDefinition()] } }),
        AutomationGetOptionsRulesEngineEntity: options,
      };
    }

    it('shows the label of a stored reference, resolving each target in one call', async () => {
      const { fixture, backend } = await setup({
        overrides: partnerOverrides(() =>
          of({
            data: {
              automationGetOptionsRulesEngineEntity: [
                { code: 'P-1', label: 'Partner One' },
                { code: 'P-2', label: 'Partner Two' },
              ],
            },
          }),
        ),
      });

      const calls = backend.callsOf('AutomationGetOptionsRulesEngineEntity');

      expect(calls).toHaveLength(1);
      expect(calls[0].variables.payload).toEqual({
        entityId: 'e-1',
        fieldCode: 'PARTNER',
        codes: ['P-1', 'P-2'],
      });

      const text = rowTexts(fixture, 0).join(' | ');

      expect(text).toContain('Partner One');
      expect(text).toContain('Partner Two');
      expect(text).not.toContain('P-1');
    });

    it('shows the code until the label arrives, then the label', async () => {
      const pending = new Subject<unknown>();
      const { fixture } = await setup({ overrides: partnerOverrides(() => pending) });

      expect(rowTexts(fixture, 0).join(' ')).toContain('P-1');

      pending.next({
        data: { automationGetOptionsRulesEngineEntity: [{ code: 'P-1', label: 'Partner One' }] },
      });
      pending.complete();
      await settle(fixture);

      expect(rowTexts(fixture, 0).join(' ')).toContain('Partner One');
    });

    it('keeps each column its own label when two fields store the same code', async () => {
      const siteField = { ...partnerField, id: 'f-site', code: 'SITE', label: 'Site' };
      const definition = partnerDefinition();
      const cell = (id: string, columnId: string) => ({
        id,
        columnId,
        value: 'ACTIVE',
        parameters: null,
      });

      definition.columns.push({
        ...definition.columns[0],
        id: 'c-site',
        sort: 1,
        fieldId: 'f-site',
      });
      definition.rows = [
        {
          id: 'p-1',
          sort: 0,
          isActive: true,
          cells: [cell('a', 'c-partner'), cell('b', 'c-site')],
        },
      ];

      const labels: Record<string, string> = { PARTNER: 'Active partner', SITE: 'Active site' };
      const { fixture } = await setup({
        overrides: {
          AutomationGetRulesEngineFields: () =>
            of({ data: { objects: [partnerField, siteField] } }),
          AutomationGetRulesEngineDefinitionsForPanel: () =>
            of({ data: { objects: [definition] } }),
          AutomationGetOptionsRulesEngineEntity: ({ payload }) =>
            of({
              data: {
                automationGetOptionsRulesEngineEntity: [
                  { code: 'ACTIVE', label: labels[payload.fieldCode] },
                ],
              },
            }),
        },
      });

      const cells = Array.from(
        root(fixture).querySelectorAll('automation-rules-engine-definition-table tbody tr td'),
      ).map((td) => td.textContent!.trim());

      expect(cells).toContain('Active partner');
      expect(cells).toContain('Active site');
    });
  });

  describe('permissions', () => {
    it('is read-only without either permission', async () => {
      const { fixture } = await setup({ permissions: [] });

      expect(root(fixture).querySelector('[data-testid="new-definition"]')).toBeNull();
      expect(root(fixture).querySelector('[data-testid="definition-handle"]')).toBeNull();
      expect(button(fixture, 'Remove Routing')).toBeNull();
      expect(root(fixture).querySelector('tbody button[aria-label^="Reorder row"]')).toBeNull();

      await openEditor(fixture, 'Routing');

      expect(byLabel(fixture, 'Name').disabled).toBe(true);
      expect(root(fixture).querySelector<HTMLButtonElement>('[data-testid="save"]')!.disabled).toBe(
        true,
      );
    });

    it('lets a rows-only account drag rows and edit cells but not the structure', async () => {
      const { fixture } = await setup({ permissions: [ROWS] });

      expect(root(fixture).querySelector('[data-testid="new-definition"]')).toBeNull();
      expect(root(fixture).querySelector('[data-testid="definition-handle"]')).toBeNull();
      expect(button(fixture, 'Remove Routing')).toBeNull();
      expect(root(fixture).querySelector('tbody button[aria-label^="Reorder row"]')).not.toBeNull();

      await openEditor(fixture, 'Routing');

      expect(byLabel(fixture, 'Name').disabled).toBe(true);
      expect(
        root(fixture).querySelector<HTMLButtonElement>('[data-testid="add-row"]')!.disabled,
      ).toBe(false);
    });

    it('gives a structure-only account the definition controls and no row handles', async () => {
      const { fixture } = await setup({ permissions: [STRUCTURE] });

      expect(root(fixture).querySelector('[data-testid="new-definition"]')).not.toBeNull();
      expect(root(fixture).querySelector('[data-testid="definition-handle"]')).not.toBeNull();
      expect(root(fixture).querySelector('tbody button[aria-label^="Reorder row"]')).toBeNull();
    });
  });
});
