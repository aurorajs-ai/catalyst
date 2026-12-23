import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { type AgentMajor } from '../data-access/agent-manager.fetcher';
import {
  MAJOR_2,
  VERSIONS,
  answered,
  configure,
  findButton,
  openRowMenu,
  press,
  removeOverlays,
  root,
  settle,
  stubResizeObserver,
  textOf,
  version,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentVersionsComponent } from './agent-versions.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

async function setup(
  options: { permissions?: string[]; overrides?: Record<string, Handler> } = {},
) {
  const backend = configure({ imports: [AgentVersionsComponent], ...options });
  const fixture = TestBed.createComponent(AgentVersionsComponent);
  const activated = vi.fn();
  fixture.componentInstance.activated.subscribe(activated);
  fixture.componentRef.setInput('major', MAJOR_2 as unknown as AgentMajor);
  await settle(fixture);

  return { fixture, backend, activated };
}

const rows = (element: HTMLElement) =>
  Array.from(element.querySelectorAll('tbody tr')).map((row) =>
    Array.from(row.querySelectorAll('td')).slice(0, 4).map(textOf),
  );

describe('AgentVersionsComponent', () => {
  beforeEach(() => stubResizeObserver());

  afterEach(() => {
    removeOverlays();
    vi.restoreAllMocks();
  });

  it('lists the versions of the major version with their status', async () => {
    const { fixture, backend } = await setup();

    expect(backend.callsOf('ToolsGetAgentVersionsForManager')[0].variables.query.where).toEqual({
      majorId: { eq: 'major-2' },
    });
    expect(rows(root(fixture))).toEqual([
      ['2.2', 'Draft', 'anthropic', 'claude-sonnet-4-5'],
      ['2.1', 'Active', 'anthropic', 'claude-sonnet-4-5'],
      ['2.0', 'Retired', 'anthropic', 'claude-sonnet-4-5'],
    ]);
  });

  it('loads the versions of the major version that is chosen next', async () => {
    const { fixture, backend } = await setup();

    fixture.componentRef.setInput('major', { ...MAJOR_2, id: 'major-1' });
    await settle(fixture);

    expect(
      backend.callsOf('ToolsGetAgentVersionsForManager').at(-1)!.variables.query.where,
    ).toEqual({ majorId: { eq: 'major-1' } });
  });

  it.each([
    ['2.2', ['Edit', 'Create a draft from this one', 'Activate', 'Export', 'Delete']],
    ['2.1', ['View', 'Create a draft from this one', 'Export']],
    ['2.0', ['View', 'Create a draft from this one', 'Activate again', 'Export']],
  ])('offers on version %s only the actions its status allows', async (label, actions) => {
    const { fixture } = await setup();

    expect(await openRowMenu(fixture, label)).toEqual(actions);
  });

  it('offers only to view with the read permission', async () => {
    const { fixture } = await setup({ permissions: ['tools.agentVersion.get'] });

    expect(await openRowMenu(fixture, '2.2')).toEqual(['View']);
    expect(findButton('Import')).toBeNull();
  });

  it.each([
    ['tools.agentVersion.editDraft', ['Edit', 'Create a draft from this one']],
    ['tools.agentVersion.activate', ['View', 'Activate']],
    ['tools.agentVersion.export', ['View', 'Export']],
    ['tools.agentVersion.delete', ['View', 'Delete']],
  ])('offers on a draft with %s the actions %s', async (permission, actions) => {
    const { fixture } = await setup({ permissions: ['tools.agentVersion.get', permission] });

    expect(await openRowMenu(fixture, '2.2')).toEqual(actions);
  });

  it('offers to import with its permission only', async () => {
    await setup({ permissions: ['tools.agentVersion.get', 'tools.agentVersion.import'] });

    expect(findButton('Import')).not.toBeNull();
  });

  it('creates a draft from a version and opens it', async () => {
    const draft = version(3, 'DRAFT');
    let versions: unknown[] = VERSIONS;
    const { fixture, backend } = await setup({
      overrides: {
        ToolsGetAgentVersionsForManager: (options) =>
          answered({ toolsGetAgentVersions: versions })(options),
        ToolsCreateDraftAgentVersionForManager: (options) => {
          versions = [draft, ...VERSIONS];

          return answered({ toolsCreateDraftAgentVersion: draft })(options);
        },
      },
    });

    await openRowMenu(fixture, '2.0');
    await press(fixture, 'Create a draft from this one');

    const { payload } = backend.callsOf('ToolsCreateDraftAgentVersionForManager')[0].variables;
    expect(payload.sourceVersionId).toBe('major-2-v0');
    expect(payload.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(textOf(root(fixture).querySelector('au-agent-version-editor h2'))).toContain('2.3');
  });

  it('deletes a draft after a confirmation', async () => {
    const { fixture, backend } = await setup({
      overrides: {
        ToolsDeleteDraftAgentVersionForManager: answered({ toolsDeleteDraftAgentVersion: true }),
      },
    });

    await openRowMenu(fixture, '2.2');
    await press(fixture, 'Delete');
    expect(backend.callsOf('ToolsDeleteDraftAgentVersionForManager')).toHaveLength(0);

    await press(fixture, 'Delete', document.querySelector('[data-slot="alert-dialog-content"]')!);

    expect(backend.callsOf('ToolsDeleteDraftAgentVersionForManager')[0].variables).toEqual({
      id: 'major-2-v2',
    });
    expect(backend.callsOf('ToolsGetAgentVersionsForManager')).toHaveLength(2);
  });

  it('downloads the file of a version with the name the API gives', async () => {
    const blobs: Blob[] = [];
    const downloads: string[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:agent';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });
    const { fixture, backend } = await setup({
      overrides: {
        ToolsExportAgentVersionForManager: answered({
          toolsExportAgentVersion: { fileName: 'assistant-2.1.agent', content: 'agent: assistant' },
        }),
      },
    });

    await openRowMenu(fixture, '2.1');
    await press(fixture, 'Export');

    expect(backend.callsOf('ToolsExportAgentVersionForManager')[0].variables).toEqual({
      id: 'major-2-v1',
    });
    expect(downloads).toEqual(['assistant-2.1.agent']);
    expect(await blobs[0].text()).toBe('agent: assistant');
  });

  it('reloads and tells the screen after an activation', async () => {
    const { fixture, backend, activated } = await setup({
      overrides: {
        ToolsActivateAgentVersionForManager: answered({ toolsActivateAgentVersion: true }),
      },
    });

    await openRowMenu(fixture, '2.2');
    await press(fixture, 'Activate');
    await press(fixture, 'Activate', document.querySelector('[data-slot="dialog-content"]')!);

    expect(backend.callsOf('ToolsActivateAgentVersionForManager')[0].variables).toEqual({
      payload: { id: 'major-2-v2' },
    });
    expect(backend.callsOf('ToolsGetAgentVersionsForManager')).toHaveLength(2);
    expect(activated).toHaveBeenCalledOnce();
  });
});
