import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  answered,
  configure,
  fill,
  findButton,
  press,
  refused,
  removeOverlays,
  settle,
  stubResizeObserver,
  textOf,
  version,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentActivationDialogComponent } from './agent-activation-dialog.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

async function setup(overrides: Record<string, Handler>) {
  const backend = configure({ imports: [AgentActivationDialogComponent], overrides });
  const fixture = TestBed.createComponent(AgentActivationDialogComponent);
  const activated = vi.fn();
  fixture.componentInstance.activated.subscribe(activated);
  fixture.componentRef.setInput('label', '2.2');
  fixture.componentRef.setInput('version', version(2, 'DRAFT'));
  await settle(fixture);

  return { fixture, backend, activated };
}

const dialog = () => document.querySelector<HTMLElement>('[data-slot="dialog-content"]');
const reason = () => document.querySelector<HTMLTextAreaElement>('#agent-activation-reason');
const payloads = (backend: Awaited<ReturnType<typeof setup>>['backend']) =>
  backend.callsOf('ToolsActivateAgentVersionForManager').map((call) => call.variables.payload);

/** Refuses until a reason travels, as the API does. */
const refuseWithoutReason =
  (translation: string, extra?: object): Handler =>
  (options) =>
    options.variables.payload.reason
      ? answered({ toolsActivateAgentVersion: true })(options)
      : refused(translation, 'Write a reason', extra)(options);

describe('AgentActivationDialogComponent', () => {
  beforeEach(() => stubResizeObserver());

  afterEach(() => {
    removeOverlays();
  });

  it('activates without asking for a reason when the API accepts', async () => {
    const { fixture, backend, activated } = await setup({
      ToolsActivateAgentVersionForManager: answered({ toolsActivateAgentVersion: true }),
    });
    expect(reason()).toBeNull();

    await press(fixture, 'Activate', dialog()!);

    expect(payloads(backend)).toEqual([{ id: 'major-2-v2' }]);
    expect(activated).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.version()).toBeNull();
  });

  it('names the fields that got worse, asks for a reason and repeats with it', async () => {
    const { fixture, backend, activated } = await setup({
      ToolsActivateAgentVersionForManager: refuseWithoutReason(
        'tools.error.agentActivationRegression',
        { fields: ['cif', 'header[total]'] },
      ),
    });

    await press(fixture, 'Activate', dialog()!);

    expect(Array.from(dialog()!.querySelectorAll('li')).map(textOf)).toEqual([
      'cif',
      'header[total]',
    ]);
    expect(findButton('Activate', dialog()!)!.disabled).toBe(true);
    await fill(fixture, '#agent-activation-reason', '   ');
    expect(findButton('Activate', dialog()!)!.disabled).toBe(true);

    await fill(fixture, '#agent-activation-reason', ' The regression is expected ');
    await press(fixture, 'Activate', dialog()!);

    expect(payloads(backend)).toEqual([
      { id: 'major-2-v2' },
      { id: 'major-2-v2', reason: 'The regression is expected' },
    ]);
    expect(activated).toHaveBeenCalledOnce();
  });

  it('asks for a reason when no battery compared the version', async () => {
    const { fixture } = await setup({
      ToolsActivateAgentVersionForManager: refuseWithoutReason(
        'tools.error.agentActivationReasonRequired',
      ),
    });

    await press(fixture, 'Activate', dialog()!);

    expect(reason()).not.toBeNull();
    expect(textOf(dialog())).toContain('No battery without errors compared this version');
  });

  it('shows the message of any other refusal and asks for no reason', async () => {
    const { fixture, activated } = await setup({
      ToolsActivateAgentVersionForManager: refused(
        'tools.error.agentProviderCheckFailed',
        'Raw message of the API',
        { params: { detail: 'ANTHROPIC_API_KEY is not configured' } },
      ),
    });

    await press(fixture, 'Activate', dialog()!);

    expect(textOf(dialog()!.querySelector('[role="alert"]'))).toBe(
      'The version cannot be activated: ANTHROPIC_API_KEY is not configured',
    );
    expect(reason()).toBeNull();
    expect(activated).not.toHaveBeenCalled();
  });
});
