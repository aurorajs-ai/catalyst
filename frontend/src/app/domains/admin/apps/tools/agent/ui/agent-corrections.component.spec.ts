import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  ALL_PERMISSIONS,
  CASES,
  MAJOR_2,
  answered,
  configure,
  correction,
  findButton,
  press,
  root,
  settle,
  stubResizeObserver,
  textOf,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentCorrectionsComponent } from './agent-corrections.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

type Status = 'PENDING' | 'AGENT_ERROR' | 'DISCARDED';

/** A backend that keeps the classification, and makes the case as the API does. */
function review(options: { isCasePossible?: boolean; statuses?: Status[] } = {}) {
  const statuses = options.statuses ?? ['PENDING', 'PENDING'];
  const rows = [
    correction('cor-1', 'run-7', 'date', statuses[0]),
    correction('cor-2', 'run-7', 'total', statuses[1]),
  ];
  let cases: object[] = CASES;
  const overrides: Record<string, Handler> = {
    ToolsGetAgentCorrectionsForManager: (operation) =>
      answered({ toolsGetAgentCorrections: rows.map((row) => ({ ...row })) })(operation),
    ToolsGetAgentCasesForManager: (operation) => answered({ toolsGetAgentCases: cases })(operation),
    ToolsReviewAgentCorrectionForManager: (operation) => {
      const { id, status } = operation.variables.payload;
      rows.find((row) => row.id === id)!.status = status;
      const isDone = rows.every((row) => row.status !== 'PENDING');
      const hasError = rows.some((row) => row.status === 'AGENT_ERROR');
      if (isDone && hasError && options.isCasePossible !== false) {
        cases = [{ ...CASES[0], id: 'case-7', runId: 'run-7', name: 'Case of run-7' }, ...CASES];
      }

      return answered({ toolsReviewAgentCorrection: true })(operation);
    },
  };

  return overrides;
}

async function setup(
  options: { permissions?: string[]; overrides?: Record<string, Handler> } = {},
) {
  const backend = configure({
    imports: [AgentCorrectionsComponent],
    permissions: options.permissions,
    overrides: options.overrides,
  });
  const fixture = TestBed.createComponent(AgentCorrectionsComponent);
  fixture.componentRef.setInput('major', MAJOR_2);
  await settle(fixture);

  return { fixture, backend };
}

const rows = (element: HTMLElement) =>
  Array.from(element.querySelectorAll('tbody tr')).map((row) =>
    Array.from(row.querySelectorAll('td')).slice(0, 4).map(textOf),
  );

describe('AgentCorrectionsComponent', () => {
  beforeEach(() => stubResizeObserver());

  it('shows the differences of the major version grouped by run', async () => {
    const { fixture, backend } = await setup();

    expect(backend.callsOf('ToolsGetAgentCorrectionsForManager')[0].variables.query.where).toEqual({
      run: { version: { majorId: { eq: 'major-2' } } },
    });
    expect(textOf(root(fixture).querySelector('h3'))).toBe('Run run-7');
    expect(rows(root(fixture))).toEqual([
      ['header[invoiceDate].value', '2026-05-03', '2026-03-05', 'Pending'],
      ['total', '2026-05-03', '2026-03-05', 'Pending'],
    ]);
  });

  it('classifies a difference and marks which one is chosen', async () => {
    const { fixture, backend } = await setup({ overrides: review() });

    expect(findButton('Mark date as an agent error')!.getAttribute('aria-pressed')).toBe('false');
    await press(fixture, 'Mark date as an agent error');

    expect(backend.callsOf('ToolsReviewAgentCorrectionForManager')[0].variables.payload).toEqual({
      id: 'cor-1',
      status: 'AGENT_ERROR',
    });
    expect(rows(root(fixture))[0][3]).toBe('Agent error');
    expect(findButton('Mark date as an agent error')!.getAttribute('aria-pressed')).toBe('true');
    expect(findButton('Discard date')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('tells that a test case was created and closes the classification', async () => {
    const { fixture } = await setup({ overrides: review() });

    await press(fixture, 'Mark date as an agent error');
    await press(fixture, 'Discard total');

    expect(textOf(root(fixture))).toContain('Test case created: Case of run-7');
    expect(findButton('Discard date')!.disabled).toBe(true);
    expect(textOf(root(fixture))).toContain('its classification cannot change');
  });

  it('tells that no case is created when all are discarded, and lets the person change', async () => {
    const { fixture } = await setup({ overrides: review() });

    await press(fixture, 'Discard date');
    await press(fixture, 'Discard total');

    expect(textOf(root(fixture))).toContain('All differences are discarded');
    expect(findButton('Mark date as an agent error')!.disabled).toBe(false);
  });

  it('tells that the run cannot become a test case', async () => {
    const { fixture } = await setup({ overrides: review({ isCasePossible: false }) });

    await press(fixture, 'Mark date as an agent error');
    await press(fixture, 'Discard total');

    expect(textOf(root(fixture))).toContain('this run cannot become one');
  });

  it('does not say whether a case exists to a person who cannot read the cases', async () => {
    const { fixture, backend } = await setup({
      overrides: review(),
      permissions: ALL_PERMISSIONS.filter((permission) => permission !== 'tools.agentCase.get'),
    });

    await press(fixture, 'Mark date as an agent error');
    await press(fixture, 'Discard total');

    expect(backend.callsOf('ToolsGetAgentCasesForManager')).toHaveLength(0);
    expect(textOf(root(fixture))).toContain('A test case is created if the run can become one.');
  });

  it('leaves out the reviewed runs until the person asks for them', async () => {
    const { fixture } = await setup({
      overrides: review({ statuses: ['DISCARDED', 'DISCARDED'] }),
    });

    expect(textOf(root(fixture))).toContain('No difference waits for a review.');

    root(fixture).querySelector<HTMLButtonElement>('[role="switch"]')!.click();
    await settle(fixture);

    expect(rows(root(fixture))).toHaveLength(2);
  });

  it('offers no classification without the review permission', async () => {
    const { fixture } = await setup({
      permissions: ALL_PERMISSIONS.filter(
        (permission) => permission !== 'tools.agentCorrection.review',
      ),
    });

    expect(rows(root(fixture))).toHaveLength(2);
    expect(findButton('Discard total')).toBeNull();
  });
});
