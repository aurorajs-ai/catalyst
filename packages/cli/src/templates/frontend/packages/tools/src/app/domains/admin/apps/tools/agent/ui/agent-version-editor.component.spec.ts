import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  MAJOR_2,
  answered,
  configure,
  fill,
  findButton,
  press,
  refused,
  root,
  settle,
  stubResizeObserver,
  textOf,
  version,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentVersionEditorComponent } from './agent-version-editor.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

async function setup(
  options: {
    status?: 'DRAFT' | 'ACTIVE' | 'RETIRED';
    permissions?: string[];
    overrides?: Record<string, Handler>;
  } = {},
) {
  const backend = configure({ imports: [AgentVersionEditorComponent], ...options });
  const fixture = TestBed.createComponent(AgentVersionEditorComponent);
  const saved = vi.fn();
  fixture.componentInstance.saved.subscribe(saved);
  fixture.componentRef.setInput('major', MAJOR_2);
  fixture.componentRef.setInput('version', version(2, options.status ?? 'DRAFT'));
  await settle(fixture);

  return { fixture, backend, saved };
}

const field = (element: HTMLElement, id: string) =>
  element.querySelector<HTMLInputElement>(`#agent-version-${id}`)!;

const FIELDS = ['provider', 'model', 'effort', 'maxTokens', 'systemPrompt', 'messageTemplate'];

describe('AgentVersionEditorComponent', () => {
  beforeEach(() => stubResizeObserver());

  it('shows the whole content of the version', async () => {
    const { fixture } = await setup();
    const element = root(fixture);

    expect(FIELDS.map((id) => field(element, id).value)).toEqual([
      'anthropic',
      'claude-sonnet-4-5',
      'low',
      '4096',
      'System prompt 2',
      'Answer in {{language}}',
    ]);
    expect(
      Array.from(element.querySelectorAll<HTMLTextAreaElement>('[data-description]')).map(
        (area) => [area.dataset['description'], area.value],
      ),
    ).toEqual([
      ['header', 'The header'],
      ['header.total', 'Total amount'],
    ]);
  });

  it('shows the input fields the template can use', async () => {
    const { fixture } = await setup();

    expect(
      Array.from(root(fixture).querySelectorAll('[data-input-field]')).map((row) =>
        row.getAttribute('data-input-field'),
      ),
    ).toEqual(['language', 'requestedFields', 'requestedFields[].key']);
  });

  it('saves the whole content of a draft', async () => {
    const { fixture, backend, saved } = await setup({
      overrides: {
        ToolsUpdateDraftAgentVersionForManager: answered({ toolsUpdateDraftAgentVersion: true }),
      },
    });
    const element = root(fixture);
    expect(findButton('Save draft')!.disabled).toBe(true);

    await fill(fixture, '#agent-version-systemPrompt', 'A better prompt');
    await fill(fixture, '#agent-version-maxTokens', '8000');
    await fill(fixture, '[data-description="header.total"]', 'Total with tax');
    await press(fixture, 'Save draft', element);

    expect(backend.callsOf('ToolsUpdateDraftAgentVersionForManager')[0].variables.payload).toEqual({
      id: 'major-2-v2',
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      effort: 'low',
      maxTokens: 8000,
      systemPrompt: 'A better prompt',
      messageTemplate: 'Answer in {{language}}',
      descriptions: { header: 'The header', 'header.total': 'Total with tax' },
    });
    expect(saved).toHaveBeenCalledOnce();
  });

  it('shows the translated message of the API that names the wrong field and keeps the edit', async () => {
    const { fixture, saved } = await setup({
      overrides: {
        ToolsUpdateDraftAgentVersionForManager: refused(
          'tools.error.agentContentInvalid',
          'raw message of the API',
          { params: { detail: 'the template uses the unknown field "lang"' } },
        ),
      },
    });

    await fill(fixture, '#agent-version-messageTemplate', '{{lang}}');
    await press(fixture, 'Save draft');

    expect(textOf(root(fixture).querySelector('[role="alert"]'))).toContain(
      'The content of the version is not valid: the template uses the unknown field "lang"',
    );
    expect(field(root(fixture), 'messageTemplate').value).toBe('{{lang}}');
    expect(saved).not.toHaveBeenCalled();
  });

  it.each(['ACTIVE', 'RETIRED'] as const)('only reads a %s version', async (status) => {
    const { fixture } = await setup({ status });
    const element = root(fixture);

    expect(FIELDS.map((id) => field(element, id).readOnly)).toEqual(FIELDS.map(() => true));
    expect(element.querySelector<HTMLTextAreaElement>('[data-description]')!.readOnly).toBe(true);
    expect(findButton('Save draft')).toBeNull();
  });

  it('only reads a draft without the permission to edit drafts', async () => {
    const { fixture } = await setup({ permissions: ['tools.agentVersion.get'] });

    expect(field(root(fixture), 'systemPrompt').readOnly).toBe(true);
    expect(findButton('Save draft')).toBeNull();
  });
});
