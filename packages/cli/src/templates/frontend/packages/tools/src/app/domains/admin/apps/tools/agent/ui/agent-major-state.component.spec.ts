import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  MAJOR_1,
  MAJOR_2,
  answered,
  configure,
  findButton,
  press,
  refused,
  root,
  settle,
  textOf,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentMajorStateComponent } from './agent-major-state.component';

async function setup(
  options: {
    major?: object;
    permissions?: string[];
    overrides?: Record<string, Handler>;
  } = {},
) {
  const backend = configure({ imports: [AgentMajorStateComponent], ...options });
  const fixture = TestBed.createComponent(AgentMajorStateComponent);
  const checked = vi.fn();
  fixture.componentInstance.checked.subscribe(checked);
  fixture.componentRef.setInput('major', options.major ?? MAJOR_2);
  await settle(fixture);

  return { fixture, backend, checked };
}

describe('AgentMajorStateComponent', () => {
  it('shows the state, its message, the date of the check and the warning of the model', async () => {
    const { fixture } = await setup();
    const text = textOf(root(fixture));

    expect(text).toContain('Error');
    expect(text).toContain('The variable ANTHROPIC_API_KEY is not configured');
    expect(text).toMatch(/Checked on 20-12-2026 \d{2}:15/);
    expect(text).toContain('The model retires on 01-03-2027');
    expect(text).toContain('The model is deprecated');
  });

  it('shows a ready major version without a message', async () => {
    const { fixture } = await setup({ major: MAJOR_1 });
    const text = textOf(root(fixture));

    expect(text).toContain('OK');
    expect(text).not.toContain('ANTHROPIC_API_KEY');
    expect(text).not.toContain('retires');
  });

  it('says when it was never checked', async () => {
    const { fixture } = await setup({ major: { ...MAJOR_1, state: null, checkedAt: null } });

    expect(textOf(root(fixture))).toContain('Never checked');
  });

  it('checks the major version again and gives the fresh one back', async () => {
    const fresh = { ...MAJOR_2, state: 'READY', stateMessage: null };
    const { fixture, backend, checked } = await setup({
      overrides: {
        ToolsCheckStateAgentMajorForManager: answered({ toolsCheckStateAgentMajor: fresh }),
      },
    });

    await press(fixture, 'Check again');

    expect(backend.callsOf('ToolsCheckStateAgentMajorForManager')[0].variables).toEqual({
      id: 'major-2',
    });
    expect(checked).toHaveBeenCalledWith(fresh);
  });

  it('shows the translated message of a check that the API refuses', async () => {
    const { fixture } = await setup({
      overrides: {
        ToolsCheckStateAgentMajorForManager: refused(
          'tools.error.agentMajorNotFound',
          'ToolsAgentMajor with id: major-2, not found',
          { params: { id: 'major-2' } },
        ),
      },
    });

    await press(fixture, 'Check again');

    expect(textOf(root(fixture).querySelector('[data-testid="check-error"]'))).toContain(
      'The major version major-2 of the agent does not exist',
    );
  });

  it('offers no check without its permission', async () => {
    await setup({ permissions: ['tools.agentMajor.get'] });

    expect(findButton('Check again')).toBeNull();
  });
});
