/**
 * Shared test doubles of the rules-engine pages: the server answers by operation name, and the
 * helpers read the rendered DOM. Imported by the two page specs only.
 */
import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule, type Translation } from '@jsverse/transloco';
import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineOperatorValueKindEnum as ValueKind,
  AutomationRulesEngineFieldValueTypeEnum as ValueType,
} from '@src/src/app/aurora.types';
import type { DocumentNode, OperationDefinitionNode } from 'graphql';
import { of, type Observable } from 'rxjs';
import automationEn from '../../../../../../../../public/i18n/automation/en.json';
import automationEs from '../../../../../../../../public/i18n/automation/es.json';
import globalEn from '../../../../../../../../public/i18n/en.json';
import globalEs from '../../../../../../../../public/i18n/es.json';

export const STRUCTURE = 'automation.rulesEngineDefinition.update';
export const ROWS = 'automation.rulesEngineDefinitionRow.update';

export const entities = [
  { id: 'e-1', rowId: 1, entityType: 'FixtureStatefulItem', label: 'Stateful item' },
  { id: 'e-2', rowId: 2, entityType: 'FixtureOther', label: 'Other entity' },
];

export const fields = [
  { id: 'f-code', entityId: 'e-1', code: 'CODE', label: 'Code', valueType: ValueType.TEXT },
  { id: 'f-other', entityId: 'e-2', code: 'OTHER', label: 'Other', valueType: ValueType.TEXT },
];

export const operators = [
  {
    id: 'o-eq',
    code: 'EQUALS',
    label: 'equals',
    valueKind: ValueKind.SINGLE,
    valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN'],
  },
];

export const actionTypes = [
  {
    id: 'a-hold',
    entityId: 'e-1',
    code: 'HOLD',
    label: 'Hold',
    parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
  },
];

export function row(id: string, sort: number, code: string) {
  return {
    id,
    sort,
    isActive: true,
    isStopsEvaluation: false,
    cells: [
      { id: `${id}-code`, columnId: 'c-code', value: code, parameters: null },
      { id: `${id}-hold`, columnId: 'c-hold', value: null, parameters: { days: 3 } },
    ],
  };
}

export function serverDefinitions() {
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

export interface SavePayload {
  id: string;
  entityId: string;
  name: string;
  columns: { id: string; kind: string; fieldId?: string; operatorId?: string }[];
  rows: { id: string; isActive: boolean; isStopsEvaluation: boolean }[];
}

/** What the server would answer to a save: the payload as persisted entities. */
export function echoSaved(payload: SavePayload) {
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
export interface Variables {
  query?: any;
  payload?: any;
  id?: any;
}

export type Handler = (variables: Variables) => Observable<unknown>;

export function operationName(document: DocumentNode): string {
  const operation = document.definitions.find(
    (definition): definition is OperationDefinitionNode =>
      definition.kind === 'OperationDefinition',
  );

  return operation!.name!.value;
}

/** An Apollo that answers by operation name; `overrides` change one answer per test. */
export function createBackend() {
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
          objects: serverDefinitions().filter((definition) =>
            query.where.id
              ? definition.id === query.where.id.eq
              : definition.entityId === query.where.entityId.eq,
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

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

export function root(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

export function button(
  fixture: ComponentFixture<unknown>,
  label: string,
): HTMLButtonElement | null {
  return root(fixture).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
}

export function byLabel(fixture: ComponentFixture<unknown>, text: string): HTMLInputElement {
  const label = Array.from(root(fixture).querySelectorAll('label')).find(
    (candidate) => candidate.textContent!.trim() === text,
  );

  if (!label) {
    throw new Error(`label "${text}" not found`);
  }

  return root(fixture).querySelector<HTMLInputElement>(`#${label!.getAttribute('for')}`)!;
}

export async function clickByTestId(
  fixture: ComponentFixture<unknown>,
  testId: string,
): Promise<void> {
  root(fixture).querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.click();
  await settle(fixture);
}

export function dialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-slot="alert-dialog-content"]');
}

export async function pressInDialog(
  fixture: ComponentFixture<unknown>,
  text: string,
): Promise<void> {
  const target = Array.from(dialog()!.querySelectorAll('button')).find(
    (candidate) => candidate.textContent!.trim() === text,
  );

  if (!target) {
    throw new Error(`dialog button "${text}" not found`);
  }

  target.click();
  await settle(fixture);
}

export function createPermissions(granted: string[] | undefined) {
  const permissions = signal(granted ?? [STRUCTURE, ROWS]);

  return {
    permissions,
    account: { hasPermission: (permission: string) => permissions().includes(permission) },
  };
}

export const translocoTesting = () =>
  TranslocoTestingModule.forRoot({
    langs: {
      en: globalEn as unknown as Translation,
      'automation/en': automationEn as unknown as Translation,
      es: globalEs as unknown as Translation,
      'automation/es': automationEs as unknown as Translation,
    },
    translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
  });
