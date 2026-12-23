import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  ALL_PERMISSIONS,
  MAJOR_2,
  answered,
  batteryRun,
  configure,
  findButton,
  press,
  refused,
  removeOverlays,
  root,
  settle,
  stubResizeObserver,
  textOf,
  version,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentBatteriesComponent, BATTERY_POLL_MS } from './agent-batteries.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

async function setup(
  options: {
    permissions?: string[];
    overrides?: Record<string, Handler>;
    caseCount?: number | null;
  } = {},
) {
  const backend = configure({
    imports: [AgentBatteriesComponent],
    permissions: options.permissions,
    overrides: options.overrides,
  });
  const fixture = TestBed.createComponent(AgentBatteriesComponent);
  fixture.componentRef.setInput('major', MAJOR_2);
  fixture.componentRef.setInput(
    'caseCount',
    options.caseCount === undefined ? 50 : options.caseCount,
  );
  await settle(fixture);

  return { fixture, backend };
}

const runs = (status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED') => ({
  ToolsGetAgentBatteryRunsForManager: answered({
    toolsGetAgentBatteryRuns: [batteryRun('battery-1', status)],
  }),
});

const dialog = () => document.querySelector<HTMLElement>('[data-slot="dialog-content"]')!;

async function choose(
  fixture: Awaited<ReturnType<typeof setup>>['fixture'],
  selector: string,
  value: string,
) {
  const select = dialog().querySelector<HTMLSelectElement>(selector)!;
  select.value = value;
  select.dispatchEvent(new Event('change'));
  await settle(fixture);
}

const cells = (element: HTMLElement) =>
  Array.from(element.querySelectorAll('tbody tr')).map((row) =>
    Array.from(row.querySelectorAll('td')).map(textOf),
  );

describe('AgentBatteriesComponent', () => {
  beforeEach(() => stubResizeObserver());

  afterEach(() => {
    removeOverlays();
    // The mocks first: a spy over a fake timer puts the fake back when it is restored, and the
    // spec files share one process.
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('lists the batteries of the major version with their state and result', async () => {
    const { fixture, backend } = await setup({
      overrides: {
        ToolsGetAgentBatteryRunsForManager: answered({
          toolsGetAgentBatteryRuns: [
            batteryRun('battery-2', 'RUNNING'),
            batteryRun('battery-1', 'COMPLETED', { hasPassed: false, activeVersionId: null }),
          ],
        }),
      },
    });

    expect(backend.callsOf('ToolsGetAgentBatteryRunsForManager')[0].variables.query.where).toEqual({
      majorId: { eq: 'major-2' },
    });
    expect(cells(root(fixture)).map((row) => row.slice(1, 6))).toEqual([
      ['2.2', '2.1', '3', 'Running', '—'],
      ['2.2', 'No active version', '3', 'Completed', 'Not passed'],
    ]);
  });

  it('shows the number of model calls and that they cost money, before the start', async () => {
    const { fixture } = await setup();

    await press(fixture, 'Start battery');
    expect(textOf(dialog())).toContain('Model calls: 100');
    expect(textOf(dialog())).toContain('cost money');

    await choose(fixture, '#battery-repetitions', '3');

    expect(textOf(dialog())).toContain('Model calls: 300');
    expect(textOf(dialog())).toContain('Test cases: 50. Repetitions: 3. Versions compared: 2.');
  });

  it('counts one version when none is active', async () => {
    const { fixture } = await setup({
      overrides: {
        ToolsGetAgentVersionsForManager: answered({
          toolsGetAgentVersions: [version(2, 'DRAFT'), version(0, 'RETIRED')],
        }),
      },
    });

    await press(fixture, 'Start battery');

    expect(textOf(dialog())).toContain('Model calls: 50');
    expect(textOf(dialog())).toContain('There is no active version');
  });

  it('offers every version but the active one as candidate', async () => {
    const { fixture } = await setup();

    await press(fixture, 'Start battery');

    expect(Array.from(dialog().querySelectorAll('#battery-candidate option')).map(textOf)).toEqual([
      '2.2 · Draft',
      '2.0 · Retired',
    ]);
  });

  it('starts the chosen candidate and reads the batteries again', async () => {
    const { fixture, backend } = await setup({
      overrides: {
        ToolsStartAgentBatteryRunForManager: answered({ toolsStartAgentBatteryRun: true }),
      },
    });

    await press(fixture, 'Start battery');
    await choose(fixture, '#battery-candidate', 'major-2-v0');
    await choose(fixture, '#battery-repetitions', '5');
    await press(fixture, 'Start battery', dialog());

    const { payload } = backend.callsOf('ToolsStartAgentBatteryRunForManager')[0].variables;
    expect(payload).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      candidateVersionId: 'major-2-v0',
      repetitions: 5,
    });
    expect(backend.callsOf('ToolsGetAgentBatteryRunsForManager')).toHaveLength(2);
  });

  it('shows the translated refusal of the API and stays open', async () => {
    const { fixture } = await setup({
      overrides: {
        ToolsStartAgentBatteryRunForManager: refused(
          'tools.error.agentBatteryNoCases',
          'Raw message of the API',
        ),
      },
    });

    await press(fixture, 'Start battery');
    await press(fixture, 'Start battery', dialog());

    expect(textOf(dialog().querySelector('[role="alert"]:not(:has(h4))'))).toContain(
      'no test case',
    );
  });

  it('says that there is no test case and offers no start', async () => {
    const { fixture } = await setup({ caseCount: 0 });

    expect(textOf(root(fixture))).toContain('There is no test case, so a battery cannot start.');
    expect(findButton('Start battery')).toBeNull();
  });

  it.each(['tools.agentBatteryRun.start', 'tools.agentVersion.get'])(
    'offers no start without %s',
    async (missing) => {
      const { fixture } = await setup({
        permissions: ALL_PERMISSIONS.filter((permission) => permission !== missing),
      });

      expect(findButton('Start battery')).toBeNull();
    },
  );

  it('opens no result without its permission', async () => {
    const { fixture } = await setup({
      permissions: ALL_PERMISSIONS.filter(
        (permission) => permission !== 'tools.agentBatteryResult.get',
      ),
    });

    expect(root(fixture).querySelector('[aria-label^="View the results"]')).toBeNull();
  });

  it('opens the comparison of a completed battery and goes back', async () => {
    const { fixture } = await setup();
    const open = root(fixture).querySelector<HTMLButtonElement>(
      '[aria-label^="View the results"]',
    )!;

    open.click();
    await settle(fixture);
    expect(root(fixture).querySelector('au-agent-battery-comparison')).not.toBeNull();

    await press(fixture, 'Back to the batteries');
    expect(root(fixture).querySelector('au-agent-battery-comparison')).toBeNull();
  });

  describe('progress', () => {
    const calls = (backend: Awaited<ReturnType<typeof setup>>['backend']) =>
      backend.callsOf('ToolsGetAgentBatteryRunsForManager').length;

    async function wait(fixture: Awaited<ReturnType<typeof setup>>['fixture']) {
      vi.advanceTimersByTime(3_000);
      await settle(fixture);
    }

    beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }));

    it.each(['PENDING', 'RUNNING'] as const)('reads a %s battery again', async (status) => {
      const { fixture, backend } = await setup({ overrides: runs(status) });

      await wait(fixture);
      await wait(fixture);

      expect(calls(backend)).toBe(3);
    });

    it.each(['COMPLETED', 'FAILED'] as const)('does not ask for a %s one', async (status) => {
      const { fixture, backend } = await setup({ overrides: runs(status) });

      await wait(fixture);

      expect(calls(backend)).toBe(1);
    });

    it('stops when the battery finishes', async () => {
      let status: 'RUNNING' | 'COMPLETED' = 'RUNNING';
      const { fixture, backend } = await setup({
        overrides: {
          ToolsGetAgentBatteryRunsForManager: (operation) =>
            runs(status).ToolsGetAgentBatteryRunsForManager(operation),
        },
      });

      status = 'COMPLETED';
      await wait(fixture);
      await wait(fixture);

      expect(calls(backend)).toBe(2);
      expect(textOf(root(fixture))).toContain('Completed');
    });

    it('waits while the page is hidden and reads again when it is shown', async () => {
      const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      const { fixture, backend } = await setup({ overrides: runs('RUNNING') });

      await wait(fixture);
      expect(calls(backend)).toBe(1);

      hidden.mockReturnValue(false);
      document.dispatchEvent(new Event('visibilitychange'));
      await settle(fixture);

      expect(calls(backend)).toBe(2);
    });

    it('stops when the component closes', async () => {
      const added = vi.spyOn(document, 'addEventListener');
      const removed = vi.spyOn(document, 'removeEventListener');
      const started = vi.spyOn(globalThis, 'setInterval');
      const cleared = vi.spyOn(globalThis, 'clearInterval');
      const { fixture } = await setup({ overrides: runs('RUNNING') });
      const [, listener] = added.mock.calls.find(([type]) => type === 'visibilitychange')!;
      const poll = started.mock.calls.findIndex(([, delay]) => delay === BATTERY_POLL_MS);
      const timer = started.mock.results[poll].value;

      fixture.destroy();

      expect(cleared).toHaveBeenCalledWith(timer);
      expect(removed).toHaveBeenCalledWith('visibilitychange', listener);
    });
  });
});
