import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  ALL_PERMISSIONS,
  MAJOR_2,
  answered,
  configure,
  findButton,
  press,
  refused,
  removeOverlays,
  root,
  settle,
  stubResizeObserver,
  textOf,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentTestsComponent } from './agent-tests.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

async function setup(
  options: { permissions?: string[]; overrides?: Record<string, Handler> } = {},
) {
  const backend = configure({
    imports: [AgentTestsComponent],
    permissions: options.permissions,
    overrides: options.overrides,
  });
  const fixture = TestBed.createComponent(AgentTestsComponent);
  fixture.componentRef.setInput('major', MAJOR_2);
  await settle(fixture);

  return { fixture, backend };
}

const caseRows = (element: HTMLElement) =>
  Array.from(element.querySelectorAll('au-agent-cases tbody tr')).map((row) =>
    Array.from(row.querySelectorAll('td')).slice(0, 2).map(textOf),
  );

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]')!;

async function rowAction(
  fixture: Awaited<ReturnType<typeof setup>>['fixture'],
  name: string,
  action: string,
) {
  await press(fixture, `Actions of test case ${name}`);
  const item = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
    (element) => textOf(element) === action,
  )!;
  item.click();
  await settle(fixture);
}

async function chooseFile(fixture: Awaited<ReturnType<typeof setup>>['fixture'], content: string) {
  const input = dialog().querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, 'files', {
    value: [new File([content], 'questions.json')],
    configurable: true,
  });
  input.dispatchEvent(new Event('change'));
  await settle(fixture);
}

describe('AgentTestsComponent', () => {
  beforeEach(() => stubResizeObserver());

  afterEach(() => removeOverlays());

  it('lists the test cases of the major version with their origin', async () => {
    const { fixture, backend } = await setup();

    expect(backend.callsOf('ToolsGetAgentCasesForManager')[0].variables.query.where).toEqual({
      majorId: { eq: 'major-2' },
    });
    expect(caseRows(root(fixture))).toEqual([
      ['Corrections of run run-1', 'From a run'],
      ['intro-purpose', 'Not from a run'],
    ]);
  });

  it('shows the data of a case, readable and not editable', async () => {
    const { fixture, backend } = await setup();

    await rowAction(fixture, 'intro-purpose', 'View');

    expect(backend.callsOf('ToolsFindAgentCaseForManager')[0].variables).toEqual({ id: 'case-1' });
    expect(textOf(dialog())).toContain('Starting data');
    expect(textOf(dialog())).toContain('What is the Key Values screen for?');
    expect(textOf(dialog())).toContain('tools.key-value.intro');
    expect(dialog().querySelector('input, textarea')).toBeNull();
  });

  it('deletes a case only after the confirmation and reads the list again', async () => {
    const { fixture, backend } = await setup({
      overrides: {
        ToolsDeleteAgentCaseForManager: answered({ toolsDeleteAgentCaseById: { id: 'case-1' } }),
      },
    });

    await rowAction(fixture, 'intro-purpose', 'Delete');
    expect(backend.callsOf('ToolsDeleteAgentCaseForManager')).toHaveLength(0);
    await press(fixture, 'Delete', dialog());

    expect(backend.callsOf('ToolsDeleteAgentCaseForManager')[0].variables).toEqual({
      id: 'case-1',
    });
    expect(backend.callsOf('ToolsGetAgentCasesForManager')).toHaveLength(2);
  });

  it('loads the chosen file and reads the list again', async () => {
    const { fixture, backend } = await setup({
      overrides: { ToolsLoadAgentCasesForManager: answered({ toolsLoadAgentCase: true }) },
    });

    await press(fixture, 'Load test cases');
    await chooseFile(fixture, '{"code":"assistant"}');
    await press(fixture, 'Load', dialog());

    expect(backend.callsOf('ToolsLoadAgentCasesForManager')[0].variables.payload).toEqual({
      content: '{"code":"assistant"}',
    });
    expect(backend.callsOf('ToolsGetAgentCasesForManager')).toHaveLength(2);
  });

  it('names the wrong case of a refused file and stays open', async () => {
    const { fixture } = await setup({
      overrides: {
        ToolsLoadAgentCasesForManager: refused('tools.error.agentCaseInvalid', 'Nothing', {
          params: { name: 'case 2 "intro"', detail: 'unknown field "total"' },
        }),
      },
    });

    await press(fixture, 'Load test cases');
    await chooseFile(fixture, '{}');
    await press(fixture, 'Load', dialog());

    expect(textOf(dialog().querySelector('[role="alert"]'))).toBe(
      'Nothing was loaded. case 2 "intro": unknown field "total"',
    );
  });

  it('gives the number of cases to the batteries', async () => {
    const { fixture } = await setup({
      overrides: { ToolsGetAgentCasesForManager: answered({ toolsGetAgentCases: [] }) },
    });

    expect(textOf(root(fixture))).toContain('There is no test case, so a battery cannot start.');
    expect(findButton('Start battery')).toBeNull();
  });

  it('offers neither load nor delete without their permissions', async () => {
    const { fixture } = await setup({
      permissions: ['tools.agentMajor.get', 'tools.agentCase.get'],
    });

    expect(findButton('Load test cases')).toBeNull();
    await press(fixture, 'Actions of test case intro-purpose');
    expect(Array.from(document.querySelectorAll('[role="menuitem"]')).map(textOf)).toEqual([
      'View',
    ]);
  });

  it('reads no case without its permission', async () => {
    const { fixture, backend } = await setup({
      permissions: ALL_PERMISSIONS.filter((permission) => permission !== 'tools.agentCase.get'),
    });

    expect(backend.callsOf('ToolsGetAgentCasesForManager')).toHaveLength(0);
    expect(findButton('Load test cases')).not.toBeNull();
    // The number of calls cannot be said, so the start is not offered, nor is it said there is none.
    expect(textOf(root(fixture))).not.toContain('There is no test case');
    expect(findButton('Start battery')).toBeNull();
  });

  it('reads no battery without its permission', async () => {
    const { fixture, backend } = await setup({
      permissions: ['tools.agentMajor.get', 'tools.agentCase.get'],
    });

    expect(root(fixture).querySelector('au-agent-batteries')).toBeNull();
    expect(backend.calls.map((call) => call.name)).toEqual(['ToolsGetAgentCasesForManager']);
  });
});
