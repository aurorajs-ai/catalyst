import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { configure, root, settle, textOf } from '../data-access/agent-manager.fixtures';
import { AgentActivationsComponent } from './agent-activations.component';

async function setup() {
  const backend = configure({ imports: [AgentActivationsComponent] });
  const fixture = TestBed.createComponent(AgentActivationsComponent);
  fixture.componentRef.setInput('agentId', 'agent-1');
  await settle(fixture);

  return { fixture, backend };
}

describe('AgentActivationsComponent', () => {
  it('asks for the activations of every version of the agent, newest first', async () => {
    const { backend } = await setup();
    const { query } = backend.callsOf('ToolsGetAgentActivationsForManager')[0].variables;

    expect(query.where).toEqual({ version: { major: { agentId: { eq: 'agent-1' } } } });
    expect(query.order).toEqual([{ field: 'rowId', dir: 'desc' }]);
  });

  it('shows who activated what, when, with which battery and why', async () => {
    const { fixture } = await setup();
    const rows = Array.from(root(fixture).querySelectorAll('tbody tr')).map((row) =>
      Array.from(row.querySelectorAll('td')).map(textOf),
    );

    expect(
      rows.map(([, account, version, previous, , reason]) => [account, version, previous, reason]),
    ).toEqual([
      ['maria', '2.1', '2.0', 'No cases yet'],
      ['System', '2.0', '—', '—'],
    ]);
    expect(rows[0][0]).toMatch(/^21-12-2026 \d{2}:30$/);
    expect(rows[0][4]).toMatch(/^21-12-2026 \d{2}:00$/);
    expect(rows[1][4]).toBe('No battery');
  });

  it('asks again after a new activation', async () => {
    const { fixture, backend } = await setup();

    fixture.componentRef.setInput('revision', 1);
    await settle(fixture);

    expect(backend.callsOf('ToolsGetAgentActivationsForManager')).toHaveLength(2);
  });
});
