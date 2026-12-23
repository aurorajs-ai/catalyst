/**
 * Test support of the agent detail screen: a fake Apollo keyed by operation name, with rows in the
 * shape the API sends them.
 */
import { signal, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { CurrentAccountService } from '@aurora';
import { TranslocoTestingModule, type Translation } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';
import globalEn from '../../../../../../../../public/i18n/en.json';
import toolsEn from '../../../../../../../../public/i18n/tools/en.json';

export interface OperationOptions {
  query?: unknown;
  mutation?: unknown;
  // The assertions read into the variables of each operation.
  variables?: any;
}

export type Handler = (options: OperationOptions) => Observable<unknown>;

export const ALL_PERMISSIONS = [
  'tools.agent.get',
  'tools.agent.update',
  'tools.agentMajor.get',
  'tools.agentMajor.checkState',
  'tools.agentVersion.get',
  'tools.agentVersion.editDraft',
  'tools.agentVersion.activate',
  'tools.agentVersion.delete',
  'tools.agentVersion.export',
  'tools.agentVersion.import',
  'tools.agentActivation.get',
  'tools.agentCase.get',
  'tools.agentCase.load',
  'tools.agentCase.delete',
  'tools.agentBatteryRun.get',
  'tools.agentBatteryRun.start',
  'tools.agentBatteryResult.get',
  'tools.agentCorrection.get',
  'tools.agentCorrection.review',
];

export const MAJOR_2 = {
  __typename: 'ToolsAgentMajor',
  id: 'major-2',
  number: 2,
  inputDefinition: {
    language: { type: 'text' },
    requestedFields: {
      type: 'list',
      items: { type: 'object', fields: { key: { type: 'text' } } },
    },
  },
  comparators: { fields: {}, listKeys: { header: ['key'] } },
  state: 'ERROR',
  stateMessage: 'The variable ANTHROPIC_API_KEY is not configured',
  checkedAt: '2026-12-20T10:15:00.000Z',
  modelRetiresAt: '2027-03-01T00:00:00.000Z',
  modelWarning: 'The model is deprecated',
};

export const MAJOR_1 = {
  ...MAJOR_2,
  id: 'major-1',
  number: 1,
  state: 'READY',
  stateMessage: null,
  modelRetiresAt: null,
  modelWarning: null,
};

export function version(
  minor: number,
  status: 'DRAFT' | 'ACTIVE' | 'RETIRED',
  majorId = 'major-2',
) {
  return {
    __typename: 'ToolsAgentVersion',
    id: `${majorId}-v${minor}`,
    majorId,
    minor,
    status,
    provider: 'anthropic',
    model: 'claude-sonnet-4-5',
    effort: 'low',
    maxTokens: 4096,
    systemPrompt: `System prompt ${minor}`,
    messageTemplate: 'Answer in {{language}}',
    descriptions: { header: 'The header', 'header.total': 'Total amount' },
    updatedAt: '2026-12-20T09:00:00.000Z',
  };
}

export const VERSIONS = [version(2, 'DRAFT'), version(1, 'ACTIVE'), version(0, 'RETIRED')];

export const USAGE = {
  __typename: 'ToolsAgentUsageFigures',
  versions: [
    {
      __typename: 'ToolsAgentVersionFigures',
      versionId: 'major-2-v0',
      version: '2.0',
      runs: 310,
      failures: 9,
      medianDurationMs: 1250,
      p95DurationMs: 4100,
      inputTokens: 1200000,
      outputTokens: 45000,
    },
    {
      __typename: 'ToolsAgentVersionFigures',
      versionId: 'major-2-v1',
      version: '2.1',
      runs: 1,
      failures: 0,
      medianDurationMs: null,
      p95DurationMs: null,
      inputTokens: 10,
      outputTokens: 5,
    },
  ],
  monthTokens: 2500,
  monthlyTokenLimit: 10000,
  isLimitReached: false,
};

export const ACTIVATIONS = [
  {
    __typename: 'ToolsAgentActivation',
    id: 'act-2',
    accountUsername: 'maria',
    reason: 'No cases yet',
    createdAt: '2026-12-21T12:30:00.000Z',
    version: { __typename: 'ToolsAgentVersion', minor: 1, major: { number: 2 } },
    previousVersion: { __typename: 'ToolsAgentVersion', minor: 0, major: { number: 2 } },
    batteryRun: {
      __typename: 'ToolsAgentBatteryRun',
      id: 'b-1',
      createdAt: '2026-12-21T11:00:00.000Z',
    },
  },
  {
    __typename: 'ToolsAgentActivation',
    id: 'act-1',
    accountUsername: null,
    reason: null,
    createdAt: '2026-12-01T08:00:00.000Z',
    version: { __typename: 'ToolsAgentVersion', minor: 0, major: { number: 2 } },
    previousVersion: null,
    batteryRun: null,
  },
];

export const CASES = [
  {
    __typename: 'ToolsAgentCase',
    id: 'case-2',
    name: 'Corrections of run run-1',
    runId: 'run-1',
    createdAt: '2026-12-20T11:00:00.000Z',
  },
  {
    __typename: 'ToolsAgentCase',
    id: 'case-1',
    name: 'intro-purpose',
    runId: null,
    createdAt: '2026-12-19T11:00:00.000Z',
  },
];

export const CASE_DETAIL = {
  __typename: 'ToolsAgentCase',
  id: 'case-1',
  input: null,
  startingData: { question: 'What is the Key Values screen for?', lang: 'en' },
  expectedValues: { coverage: 'ANSWERED', citedSectionIds: ['tools.key-value.intro'] },
};

export function batteryRun(
  id: string,
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED',
  extra: object = {},
) {
  return {
    __typename: 'ToolsAgentBatteryRun',
    id,
    candidateVersionId: 'major-2-v2',
    activeVersionId: 'major-2-v1',
    repetitions: 3,
    status,
    hasPassed: null,
    accountUsername: 'maria',
    createdAt: '2026-12-21T11:00:00.000Z',
    ...extra,
  };
}

export const COMPARISON = {
  __typename: 'ToolsAgentBatteryComparison',
  comparedCases: 2,
  errorCaseIds: ['case-2'],
  differingCases: [
    {
      __typename: 'ToolsAgentBatteryDifferingCase',
      agentCaseId: 'case-1',
      fields: ['header[cif]'],
    },
  ],
  fields: [
    {
      __typename: 'ToolsAgentBatteryFieldFigures',
      field: 'total',
      cases: 2,
      candidateHits: 2,
      activeHits: 1,
      difference: 1,
      isWorse: false,
      isUnstable: false,
    },
    {
      __typename: 'ToolsAgentBatteryFieldFigures',
      field: 'header[cif]',
      cases: 2,
      candidateHits: 0,
      activeHits: 2,
      difference: -2,
      isWorse: true,
      isUnstable: true,
    },
  ],
  versions: [
    {
      __typename: 'ToolsAgentBatteryVersionFigures',
      versionId: 'major-2-v2',
      inputTokens: 1200,
      outputTokens: 90,
    },
    {
      __typename: 'ToolsAgentBatteryVersionFigures',
      versionId: 'major-2-v1',
      inputTokens: 1000,
      outputTokens: 80,
    },
  ],
};

function result(
  agentCaseId: string,
  versionId: string,
  repetition: number,
  cif: string | null,
  durationMs: number,
  error: string | null = null,
) {
  return {
    __typename: 'ToolsAgentBatteryResult',
    id: `${agentCaseId}-${versionId}-${repetition}`,
    agentCaseId,
    versionId,
    repetition,
    output: cif === null ? null : { total: 10, header: [{ key: 'cif', value: cif }] },
    durationMs,
    error,
  };
}

export const RESULTS = [
  result('case-1', 'major-2-v2', 1, 'B222', 100),
  result('case-1', 'major-2-v2', 2, 'B333', 300),
  result('case-1', 'major-2-v1', 1, 'B111', 500),
  result('case-2', 'major-2-v2', 1, null, 200, 'The provider did not answer'),
];

export const EXPECTATIONS = [
  {
    __typename: 'ToolsAgentCase',
    id: 'case-1',
    name: 'intro-purpose',
    expectedValues: { header: [{ key: 'cif', value: 'B111' }] },
  },
  {
    __typename: 'ToolsAgentCase',
    id: 'case-2',
    name: 'Corrections of run run-1',
    expectedValues: { total: 10 },
  },
];

export function correction(
  id: string,
  runId: string,
  fieldPath: string,
  status: 'PENDING' | 'AGENT_ERROR' | 'DISCARDED' = 'PENDING',
) {
  return {
    __typename: 'ToolsAgentCorrection',
    id,
    runId,
    fieldPath,
    answeredValue: '2026-05-03',
    finalValue: '2026-03-05',
    status,
    createdAt: '2026-12-21T09:00:00.000Z',
  };
}

/** A refusal as the API sends it through Apollo. */
export function refusal(
  translation: string,
  message: string,
  extra: object = {},
): CombinedGraphQLErrors {
  return new CombinedGraphQLErrors({
    errors: [
      {
        message: 'Bad Request Exception',
        extensions: {
          code: 'BAD_REQUEST',
          originalError: { statusCode: 400, message, translation, params: {}, ...extra },
        },
      },
    ],
  });
}

export const refused =
  (translation: string, message: string, extra?: object): Handler =>
  () =>
    throwError(() => refusal(translation, message, extra));

export const answered =
  (data: Record<string, unknown>): Handler =>
  () =>
    of({ data });

export function operationName(options: OperationOptions): string {
  const document = (options.query ?? options.mutation) as {
    definitions: { name?: { value: string } }[];
  };

  return document.definitions[0].name!.value;
}

export function createBackend(overrides: Record<string, Handler> = {}) {
  const handlers: Record<string, Handler> = {
    ToolsGetAgentMajorsForManager: answered({ toolsGetAgentMajors: [MAJOR_2, MAJOR_1] }),
    ToolsGetAgentVersionsForManager: answered({ toolsGetAgentVersions: VERSIONS }),
    ToolsGetAgentActivationsForManager: answered({ toolsGetAgentActivations: ACTIVATIONS }),
    ToolsGetUsageAgent: answered({ toolsGetUsageAgent: USAGE }),
    ToolsGetAgentCasesForManager: answered({ toolsGetAgentCases: CASES }),
    ToolsFindAgentCaseForManager: answered({ toolsFindAgentCaseById: CASE_DETAIL }),
    ToolsGetAgentCaseExpectationsForManager: answered({ toolsGetAgentCases: EXPECTATIONS }),
    ToolsGetAgentBatteryRunsForManager: answered({
      toolsGetAgentBatteryRuns: [batteryRun('battery-1', 'COMPLETED', { hasPassed: false })],
    }),
    ToolsGetAgentBatteryComparisonForManager: answered({
      toolsGetComparisonAgentBatteryResult: COMPARISON,
    }),
    ToolsGetAgentBatteryResultsForManager: answered({ toolsGetAgentBatteryResults: RESULTS }),
    ToolsGetAgentCorrectionsForManager: answered({
      toolsGetAgentCorrections: [
        correction('cor-1', 'run-7', 'header[invoiceDate].value'),
        correction('cor-2', 'run-7', 'total'),
      ],
    }),
    ...overrides,
  };
  const calls: { name: string; variables: any }[] = [];
  const run = (options: OperationOptions) => {
    const name = operationName(options);
    calls.push({ name, variables: options.variables });
    const handler = handlers[name];
    if (!handler) throw new Error(`No handler for ${name}`);

    return handler(options);
  };

  return {
    apollo: { query: run, mutate: run },
    handlers,
    calls,
    callsOf: (name: string) => calls.filter((call) => call.name === name),
  };
}

export function createAccount(granted: string[] = ALL_PERMISSIONS) {
  const permissions = signal(granted);

  return { hasPermission: (permission: string) => permissions().includes(permission) };
}

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  for (let turn = 0; turn < 3; turn++) {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }
  fixture.detectChanges();
}

export function configure(options: {
  imports: Type<unknown>[];
  permissions?: string[];
  overrides?: Record<string, Handler>;
  providers?: unknown[];
}) {
  const backend = createBackend(options.overrides);
  TestBed.configureTestingModule({
    imports: [
      ...options.imports,
      TranslocoTestingModule.forRoot({
        langs: {
          en: globalEn as unknown as Translation,
          'tools/en': toolsEn as unknown as Translation,
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        preloadLangs: true,
      }),
    ],
    providers: [
      { provide: Apollo, useValue: backend.apollo },
      { provide: CurrentAccountService, useValue: createAccount(options.permissions) },
      ...((options.providers ?? []) as never[]),
    ],
  });

  return backend;
}

/** jsdom has no ResizeObserver, which the Helm tabs and date pickers need. */
export function stubResizeObserver(): void {
  globalThis.ResizeObserver ??= class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}

export function removeOverlays(): void {
  document.querySelectorAll('.cdk-overlay-container').forEach((container) => container.remove());
}

export const root = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;

export const textOf = (element: Element | null | undefined): string =>
  (element?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** A button of the screen or of an open overlay, by its visible text or its accessible name. */
export function findButton(
  label: string,
  within: ParentNode = document.body,
): HTMLButtonElement | null {
  return (
    Array.from(within.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidate) => textOf(candidate) === label || candidate.getAttribute('aria-label') === label,
    ) ?? null
  );
}

export async function press(
  fixture: ComponentFixture<unknown>,
  label: string,
  within?: ParentNode,
): Promise<void> {
  const target = findButton(label, within);
  if (!target) throw new Error(`button "${label}" not found`);
  target.click();
  await settle(fixture);
}

/** The labels of the actions the menu of a version row offers. */
export async function openRowMenu(
  fixture: ComponentFixture<unknown>,
  versionLabel: string,
): Promise<string[]> {
  await press(fixture, `Actions of version ${versionLabel}`);

  return Array.from(document.querySelectorAll('[role="menuitem"]')).map(textOf);
}

export async function fill(
  fixture: ComponentFixture<unknown>,
  selector: string,
  value: string,
): Promise<void> {
  const field = document.body.querySelector<HTMLInputElement>(selector)!;
  field.value = value;
  field.dispatchEvent(new Event('input'));
  await settle(fixture);
}
