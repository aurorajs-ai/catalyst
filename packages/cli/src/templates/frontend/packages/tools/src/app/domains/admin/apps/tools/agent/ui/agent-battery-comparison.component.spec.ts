import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  ALL_PERMISSIONS,
  batteryRun,
  configure,
  root,
  settle,
  stubResizeObserver,
  textOf,
} from '../data-access/agent-manager.fixtures';
import { AgentBatteryComparisonComponent } from './agent-battery-comparison.component';

async function setup(permissions?: string[]) {
  const backend = configure({ imports: [AgentBatteryComparisonComponent], permissions });
  const fixture = TestBed.createComponent(AgentBatteryComparisonComponent);
  fixture.componentRef.setInput('batteryRun', batteryRun('battery-1', 'COMPLETED'));
  fixture.componentRef.setInput('listKeys', { header: ['key'] });
  fixture.componentRef.setInput('versionLabels', { 'major-2-v2': '2.2', 'major-2-v1': '2.1' });
  await settle(fixture);

  return { fixture, backend };
}

const rows = (element: HTMLElement, testId: string) =>
  Array.from(element.querySelectorAll(`[data-testid="${testId}"] tbody tr`)).map((row) =>
    Array.from(row.querySelectorAll('td')).map(textOf),
  );

describe('AgentBatteryComparisonComponent', () => {
  beforeEach(() => stubResizeObserver());

  it('shows the figures of both versions per field and says in words what got worse', async () => {
    const { fixture } = await setup();

    expect(rows(root(fixture), 'fields')).toEqual([
      ['total', '2', '2', '1', '+1', ''],
      ['header[cif]', '2', '0', '2', '-2', 'Worse Unstable'],
    ]);
  });

  it('shows the tokens, the median duration and the errors of each version', async () => {
    const { fixture } = await setup();

    expect(rows(root(fixture), 'versions')).toEqual([
      ['2.2', '1,200', '90', '200 ms', '1'],
      ['2.1', '1,000', '80', '500 ms', '0'],
    ]);
  });

  it('shows each differing case with the expected value and both answers', async () => {
    const { fixture } = await setup();
    const differing = root(fixture).querySelector<HTMLElement>('[data-testid="differing"]')!;

    expect(textOf(differing)).toContain('intro-purpose');
    const [row] = rows(root(fixture), 'differing');
    expect(row[0]).toBe('header[cif]');
    expect(row[1]).toContain('B111');
    expect(row[2]).toContain('Repetition 1');
    expect(row[2]).toContain('B222');
    expect(row[2]).toContain('B333');
    expect(row[3]).toContain('B111');
    expect(row[3]).not.toContain('B222');
  });

  it('shows why a case ended in error', async () => {
    const { fixture } = await setup();
    const errors = root(fixture).querySelector('[data-testid="errors"]');

    expect(textOf(errors)).toContain('Corrections of run run-1');
    expect(textOf(errors)).toContain('The provider did not answer');
  });

  it('reads no case without its permission and names none', async () => {
    const { fixture, backend } = await setup(
      ALL_PERMISSIONS.filter((permission) => permission !== 'tools.agentCase.get'),
    );

    expect(backend.callsOf('ToolsGetAgentCaseExpectationsForManager')).toHaveLength(0);
    expect(textOf(root(fixture).querySelector('[data-testid="differing"]'))).toContain('case-1');
  });
});
