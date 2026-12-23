import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  answered,
  configure,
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
import { AgentVersionImportDialogComponent } from './agent-version-import-dialog.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

async function setup(overrides: Record<string, Handler>) {
  const backend = configure({ imports: [AgentVersionImportDialogComponent], overrides });
  const fixture = TestBed.createComponent(AgentVersionImportDialogComponent);
  const imported = vi.fn();
  fixture.componentInstance.imported.subscribe(imported);
  fixture.componentRef.setInput('open', true);
  await settle(fixture);

  return { fixture, backend, imported };
}

const dialog = () => document.querySelector<HTMLElement>('[data-slot="dialog-content"]')!;

async function choose(fixture: Awaited<ReturnType<typeof setup>>['fixture'], content: string) {
  const input = dialog().querySelector<HTMLInputElement>('input[type="file"]')!;
  const file = new File([content], 'assistant-2.4.agent');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
  await settle(fixture);
}

describe('AgentVersionImportDialogComponent', () => {
  beforeEach(() => stubResizeObserver());

  afterEach(() => {
    removeOverlays();
  });

  it('sends the text of the chosen file and gives back the draft', async () => {
    const draft = version(4, 'DRAFT');
    const { fixture, backend, imported } = await setup({
      ToolsImportAgentVersionForManager: answered({ toolsImportAgentVersion: draft }),
    });
    expect(findButton('Import', dialog())!.disabled).toBe(true);

    await choose(fixture, 'agent: assistant\nversion: 2.4\n');
    await press(fixture, 'Import', dialog());

    const { payload } = backend.callsOf('ToolsImportAgentVersionForManager')[0].variables;
    expect(payload.content).toBe('agent: assistant\nversion: 2.4\n');
    expect(payload.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(imported).toHaveBeenCalledWith(draft);
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('shows the message of a refused file and stays open', async () => {
    const { fixture, imported } = await setup({
      ToolsImportAgentVersionForManager: refused(
        'tools.error.agentVersionExists',
        'Raw message of the API',
        { params: { version: '2.4' } },
      ),
    });

    await choose(fixture, 'agent: assistant');
    await press(fixture, 'Import', dialog());

    expect(textOf(dialog().querySelector('[role="alert"]'))).toBe(
      'Version 2.4 already exists: change the version in the file',
    );
    expect(fixture.componentInstance.open()).toBe(true);
    expect(imported).not.toHaveBeenCalled();
  });
});
