import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { toast } from '@spartan-ng/brain/sonner';
import {
  MAJOR_1,
  answered,
  configure,
  fill,
  findButton,
  press,
  root,
  settle,
  stubResizeObserver,
  textOf,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentActivationsComponent } from '../ui/agent-activations.component';
import { AgentVersionsComponent } from '../ui/agent-versions.component';
import AgentDetailComponent from './agent-detail.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const AGENT = {
  __typename: 'ToolsAgent',
  id: 'agent-1',
  rowId: 1,
  code: 'assistant',
  boundedContext: 'tools',
  threshold: 1,
  monthlyTokenLimit: 5000,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

async function setup(
  options: { permissions?: string[]; overrides?: Record<string, Handler> } = {},
) {
  let agent = AGENT;
  const router = { navigate: vi.fn() };
  const backend = configure({
    imports: [AgentDetailComponent],
    permissions: options.permissions,
    overrides: {
      ToolsUpdateAgentById: (operation) => {
        agent = { ...agent, ...operation.variables.payload };

        return answered({ toolsUpdateAgentById: agent })(operation);
      },
      ToolsFindAgentById: (operation) => answered({ object: agent })(operation),
      ...options.overrides,
    },
    providers: [
      { provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'edit', item: AGENT } } } },
      { provide: Router, useValue: router },
    ],
  });
  const fixture = TestBed.createComponent(AgentDetailComponent);
  await settle(fixture);

  return { fixture, backend, router };
}

const tabs = (element: HTMLElement) =>
  Array.from(element.querySelectorAll('[role="tab"]')).map(textOf);

describe('AgentDetailComponent', () => {
  beforeEach(() => stubResizeObserver());

  it('names the agent and opens on the newest major version', async () => {
    const { fixture, backend } = await setup();

    expect(textOf(root(fixture).querySelector('h1'))).toBe('assistant');
    expect(backend.callsOf('ToolsGetAgentMajorsForManager')[0].variables.query.where).toEqual({
      agentId: { eq: 'agent-1' },
    });
    expect(tabs(root(fixture))).toEqual(['Versions', 'Use', 'Activations', 'Tests', 'Corrections']);
    expect(backend.callsOf('ToolsGetAgentVersionsForManager')[0].variables.query.where).toEqual({
      majorId: { eq: 'major-2' },
    });
  });

  it('shows the versions and the state of the major version the person chooses', async () => {
    const { fixture, backend } = await setup();
    const select = root(fixture).querySelector<HTMLSelectElement>('select')!;

    select.value = 'major-1';
    select.dispatchEvent(new Event('change'));
    await settle(fixture);

    expect(
      backend.callsOf('ToolsGetAgentVersionsForManager').at(-1)!.variables.query.where,
    ).toEqual({ majorId: { eq: 'major-1' } });
    expect(textOf(root(fixture).querySelector('au-agent-major-state'))).toContain('OK');
  });

  it('opens with the read permission of the agent only and reads nothing else', async () => {
    const { fixture, backend } = await setup({ permissions: ['tools.agent.get'] });

    expect(textOf(root(fixture).querySelector('h1'))).toBe('assistant');
    expect(tabs(root(fixture))).toEqual(['Use']);
    expect([...new Set(backend.calls.map((call) => call.name))]).toEqual(['ToolsGetUsageAgent']);
    expect(findButton('Save')).toBeNull();
    expect(root(fixture).querySelector('au-agent-major-state')).toBeNull();
    expect(textOf(root(fixture).querySelector('[data-testid="settings"]'))).toContain('5,000');
  });

  it.each([
    [
      ['tools.agentMajor.get', 'tools.agentVersion.get'],
      ['Versions', 'Use'],
    ],
    [['tools.agentActivation.get'], ['Use', 'Activations']],
    [
      ['tools.agentMajor.get', 'tools.agentCase.get'],
      ['Use', 'Tests'],
    ],
    [
      ['tools.agentMajor.get', 'tools.agentCase.load'],
      ['Use', 'Tests'],
    ],
    [
      ['tools.agentMajor.get', 'tools.agentBatteryRun.get'],
      ['Use', 'Tests'],
    ],
    [
      ['tools.agentMajor.get', 'tools.agentCorrection.get'],
      ['Use', 'Corrections'],
    ],
    // Both tabs need the major version.
    [['tools.agentCase.get', 'tools.agentCorrection.get'], ['Use']],
    // The versions need the shape of their major version.
    [['tools.agentVersion.get'], ['Use']],
  ])('shows with %s the tabs %s', async (permissions, expected) => {
    const { fixture } = await setup({ permissions: ['tools.agent.get', ...permissions] });

    expect(tabs(root(fixture))).toEqual(expected);
  });

  it('saves the threshold and the monthly limit, stays and refreshes the use', async () => {
    const { fixture, backend, router } = await setup();
    expect(findButton('Save')!.disabled).toBe(true);

    await fill(fixture, '#threshold', '3');
    await fill(fixture, '#monthlyTokenLimit', '9000');
    await press(fixture, 'Save');

    expect(backend.callsOf('ToolsUpdateAgentById')[0].variables.payload).toEqual({
      id: 'agent-1',
      threshold: 3,
      monthlyTokenLimit: 9000,
    });
    expect(router.navigate).not.toHaveBeenCalled();
    expect(backend.callsOf('ToolsGetUsageAgent')).toHaveLength(2);
  });

  it('removes the limit when its field is emptied', async () => {
    const { fixture, backend } = await setup();

    await fill(fixture, '#monthlyTokenLimit', '');
    await press(fixture, 'Save');

    expect(
      backend.callsOf('ToolsUpdateAgentById')[0].variables.payload.monthlyTokenLimit,
    ).toBeNull();
  });

  it.each(['#threshold', '#monthlyTokenLimit'])('does not save a negative %s', async (field) => {
    const { fixture } = await setup();

    await fill(fixture, field, '-1');
    expect(findButton('Save')!.disabled).toBe(true);

    await fill(fixture, field, '0');
    expect(findButton('Save')!.disabled).toBe(false);
  });

  it('reads the state and the activations again after an activation', async () => {
    const { fixture, backend } = await setup();
    const versions = fixture.debugElement.query(By.directive(AgentVersionsComponent))
      .componentInstance as AgentVersionsComponent;

    versions.activated.emit();
    await settle(fixture);

    expect(backend.callsOf('ToolsGetAgentMajorsForManager')).toHaveLength(2);
    expect(
      (
        fixture.debugElement.query(By.directive(AgentActivationsComponent))
          .componentInstance as AgentActivationsComponent
      ).revision(),
    ).toBe(1);
  });

  it('moves to the major version of an imported draft', async () => {
    const { fixture, backend } = await setup();
    const versions = fixture.debugElement.query(By.directive(AgentVersionsComponent))
      .componentInstance as AgentVersionsComponent;

    versions.imported.emit({ majorId: MAJOR_1.id } as never);
    await settle(fixture);

    expect(versions.major().id).toBe(MAJOR_1.id);
    expect(
      backend.callsOf('ToolsGetAgentVersionsForManager').at(-1)!.variables.query.where,
    ).toEqual({ majorId: { eq: MAJOR_1.id } });
  });

  it('keeps its major version and says so when the draft belongs to another agent', async () => {
    const { fixture } = await setup();
    // Asked each time: a screen without a major version destroys the component.
    const versions = () =>
      fixture.debugElement.query(By.directive(AgentVersionsComponent))
        ?.componentInstance as AgentVersionsComponent;
    const before = versions().major().id;

    versions().imported.emit({ majorId: 'major-of-another-agent' } as never);
    await settle(fixture);

    expect(versions()?.major().id).toBe(before);
    expect(toast.warning).toHaveBeenCalledWith(
      'The file belongs to another agent. The draft was created in that agent, not in this one.',
    );
  });

  it('reads the cases and batteries only while their tab is open', async () => {
    const { fixture, backend } = await setup();
    const tab = (name: string) =>
      Array.from(root(fixture).querySelectorAll<HTMLElement>('[role="tab"]')).find(
        (element) => textOf(element) === name,
      )!;
    expect(backend.callsOf('ToolsGetAgentBatteryRunsForManager')).toHaveLength(0);

    tab('Tests').click();
    await settle(fixture);
    expect(backend.callsOf('ToolsGetAgentBatteryRunsForManager')).toHaveLength(1);

    tab('Corrections').click();
    await settle(fixture);
    expect(root(fixture).querySelector('au-agent-tests')).toBeNull();
    expect(backend.callsOf('ToolsGetAgentCorrectionsForManager')).toHaveLength(1);
  });
});
