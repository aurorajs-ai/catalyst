import { CdkDropList } from '@angular/cdk/drag-drop';
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { CurrentAccountService } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineOperatorValueKindEnum as ValueKind,
  AutomationRulesEngineFieldValueTypeEnum as ValueType,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { Subject, of, throwError } from 'rxjs';
import { RulesEngineDefinitionTable } from '../ui/rules-engine-definition-table.component';
import {
  ROWS,
  STRUCTURE,
  button,
  byLabel,
  clickByTestId,
  createBackend,
  createPermissions,
  entities,
  pressInDialog,
  root,
  settle,
  translocoTesting,
  type Handler,
} from './rules-engine-definition-panel.fixtures';
import RulesEngineDefinitionPanelPage from './rules-engine-definition-panel.page';

async function setup(
  options: {
    permissions?: string[];
    overrides?: Record<string, Handler>;
    entityId?: string;
  } = {},
) {
  const backend = createBackend();
  const { account } = createPermissions(options.permissions);
  const navigate = vi.fn();

  Object.assign(backend.overrides, options.overrides);
  TestBed.configureTestingModule({
    imports: [RulesEngineDefinitionPanelPage, translocoTesting()],
    providers: [
      { provide: Apollo, useValue: backend.apollo },
      { provide: CurrentAccountService, useValue: account },
      { provide: Router, useValue: { navigate } },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            data: { entities },
            queryParamMap: convertToParamMap(
              options.entityId ? { entityId: options.entityId } : {},
            ),
          },
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(RulesEngineDefinitionPanelPage);

  await settle(fixture);

  return { fixture, backend, navigate };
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

function tableOf(fixture: ComponentFixture<unknown>, index: number) {
  return fixture.debugElement.queryAll(By.directive(RulesEngineDefinitionTable))[index];
}

describe('RulesEngineDefinitionPanelPage (list)', () => {
  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((container) => container.remove());
  });

  describe('entity selection', () => {
    it('loads only the vocabulary and the definitions of the chosen entity', async () => {
      const { fixture, backend } = await setup();

      expect(
        backend.callsOf('AutomationGetRulesEngineDefinitionsForPanel')[0].variables.query.where,
      ).toEqual({ entityId: { eq: 'e-1' } });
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
      ).toEqual({ entityId: { eq: 'e-2' } });
      expect(definitionNames(fixture)).toEqual(['Other rule']);
    });

    it('opens on the entity named by the entityId query parameter, else on the first', async () => {
      const { fixture, backend } = await setup({ entityId: 'e-2' });

      expect(
        backend.callsOf('AutomationGetRulesEngineDefinitionsForPanel')[0].variables.query.where,
      ).toEqual({ entityId: { eq: 'e-2' } });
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

  describe('navigation', () => {
    it('opens the detail of a new definition for the chosen entity', async () => {
      const { fixture, navigate } = await setup();

      await clickByTestId(fixture, 'new-definition');

      expect(navigate).toHaveBeenCalledWith(['/automation/rules-engine-definition/new'], {
        queryParams: { entityId: 'e-1' },
      });
    });

    it('opens the detail of an existing definition by its id', async () => {
      const { fixture, navigate } = await setup();

      button(fixture, 'Edit Second')!.click();
      await settle(fixture);

      expect(navigate).toHaveBeenCalledWith(['/automation/rules-engine-definition', 'd-2']);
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
        { id: 'd-2' },
      );
      expect(definitionNames(fixture)).toEqual(['Routing']);
    });

    it('keeps the definition when the server rejects the delete', async () => {
      const { fixture } = await setup({
        overrides: {
          AutomationDeleteRulesEngineDefinitionForPanel: () =>
            throwError(() => new Error('rejected')),
        },
      });

      button(fixture, 'Remove Second')!.click();
      await settle(fixture);
      await pressInDialog(fixture, 'Delete');

      expect(definitionNames(fixture)).toEqual(['Routing', 'Second']);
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
          {
            id: 'p-1',
            sort: 0,
            isActive: true,
            isStopsEvaluation: false,
            cells: [cell('p-1', 'P-1')],
          },
          {
            id: 'p-2',
            sort: 1,
            isActive: true,
            isStopsEvaluation: false,
            cells: [cell('p-2', 'P-2')],
          },
          {
            id: 'p-3',
            sort: 2,
            isActive: true,
            isStopsEvaluation: false,
            cells: [cell('p-3', 'P-1')],
          },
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

    it('shows a stored BOOLEAN as the translated Yes/No without querying options', async () => {
      const urgentField = {
        id: 'f-urgent',
        entityId: 'e-1',
        code: 'IS_URGENT',
        label: 'Is urgent',
        valueType: ValueType.BOOLEAN,
      };
      const definition = partnerDefinition();
      const cell = (rowId: string, value: string) => ({
        id: `${rowId}-c`,
        columnId: 'c-urgent',
        value,
        parameters: null,
      });

      definition.columns = [{ ...definition.columns[0], id: 'c-urgent', fieldId: 'f-urgent' }];
      definition.rows = [
        {
          id: 'u-1',
          sort: 0,
          isActive: true,
          isStopsEvaluation: false,
          cells: [cell('u-1', 'true')],
        },
        {
          id: 'u-2',
          sort: 1,
          isActive: true,
          isStopsEvaluation: false,
          cells: [cell('u-2', 'false')],
        },
      ];

      const { fixture, backend } = await setup({
        overrides: {
          AutomationGetRulesEngineFields: () => of({ data: { objects: [urgentField] } }),
          AutomationGetRulesEngineDefinitionsForPanel: () =>
            of({ data: { objects: [definition] } }),
        },
      });

      expect(rowTexts(fixture, 0)).toEqual(['Yes', 'No']);
      expect(backend.callsOf('AutomationGetOptionsRulesEngineEntity')).toHaveLength(0);

      TestBed.inject(TranslocoService).setActiveLang('es');
      await settle(fixture);

      expect(rowTexts(fixture, 0)).toEqual(['Sí', 'No']);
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

    it('resolves every element of a list cell in the same call as the single values', async () => {
      const inOperator = {
        id: 'o-in',
        code: 'IN',
        label: 'is one of',
        valueKind: ValueKind.LIST,
        valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
      };
      const definition = partnerDefinition();

      definition.columns[0].operatorId = 'o-in';
      definition.rows = [
        {
          id: 'p-1',
          sort: 0,
          isActive: true,
          isStopsEvaluation: false,
          cells: [
            {
              id: 'a',
              columnId: 'c-partner',
              value: null,
              values: ['P-1', 'P-2'],
              parameters: null,
            },
          ],
        },
      ] as unknown as typeof definition.rows;

      const { fixture, backend } = await setup({
        overrides: {
          AutomationGetRulesEngineFields: () => of({ data: { objects: [partnerField] } }),
          AutomationGetRulesEngineOperators: () => of({ data: { objects: [inOperator] } }),
          AutomationGetRulesEngineDefinitionsForPanel: () =>
            of({ data: { objects: [definition] } }),
          AutomationGetOptionsRulesEngineEntity: () =>
            of({
              data: {
                automationGetOptionsRulesEngineEntity: [
                  { code: 'P-1', label: 'Partner One' },
                  { code: 'P-2', label: 'Partner Two' },
                ],
              },
            }),
        },
      });

      const calls = backend.callsOf('AutomationGetOptionsRulesEngineEntity');

      expect(calls).toHaveLength(1);
      expect(calls[0].variables.payload).toEqual({
        entityId: 'e-1',
        fieldCode: 'PARTNER',
        codes: ['P-1', 'P-2'],
      });
      expect(rowTexts(fixture, 0).join(' | ')).toContain('Partner One, Partner Two');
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
          isStopsEvaluation: false,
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
      // Reading a definition stays possible.
      expect(button(fixture, 'Edit Routing')).not.toBeNull();
    });

    it('lets a rows-only account drag rows but not create, delete or order definitions', async () => {
      const { fixture } = await setup({ permissions: [ROWS] });

      expect(root(fixture).querySelector('[data-testid="new-definition"]')).toBeNull();
      expect(root(fixture).querySelector('[data-testid="definition-handle"]')).toBeNull();
      expect(button(fixture, 'Remove Routing')).toBeNull();
      expect(root(fixture).querySelector('tbody button[aria-label^="Reorder row"]')).not.toBeNull();
    });

    it('gives a structure-only account the definition controls and no row handles', async () => {
      const { fixture } = await setup({ permissions: [STRUCTURE] });

      expect(root(fixture).querySelector('[data-testid="new-definition"]')).not.toBeNull();
      expect(root(fixture).querySelector('[data-testid="definition-handle"]')).not.toBeNull();
      expect(button(fixture, 'Remove Routing')).not.toBeNull();
      expect(root(fixture).querySelector('tbody button[aria-label^="Reorder row"]')).toBeNull();
    });
  });
});
