import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DatePicker } from '@aurora';
import {
  USAGE,
  answered,
  configure,
  root,
  settle,
  stubResizeObserver,
  textOf,
  type Handler,
} from '../data-access/agent-manager.fixtures';
import { AgentUsageComponent } from './agent-usage.component';

async function setup(overrides: Record<string, Handler> = {}) {
  const backend = configure({ imports: [AgentUsageComponent], overrides });
  const fixture = TestBed.createComponent(AgentUsageComponent);
  fixture.componentRef.setInput('agentId', 'agent-1');
  await settle(fixture);

  return { fixture, backend };
}

const usage = (figures: object) => ({
  ToolsGetUsageAgent: answered({ toolsGetUsageAgent: { ...USAGE, ...figures } }),
});

const text = (element: HTMLElement, testId: string) =>
  textOf(element.querySelector(`[data-testid="${testId}"]`));

describe('AgentUsageComponent', () => {
  beforeEach(() => {
    stubResizeObserver();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-23T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks for the current month by default', async () => {
    const { backend } = await setup();

    expect(backend.callsOf('ToolsGetUsageAgent')[0].variables).toEqual({
      id: 'agent-1',
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-24T00:00:00.000Z',
    });
  });

  it('asks again for the chosen period', async () => {
    const { fixture, backend } = await setup();
    const [from, to] = fixture.debugElement
      .queryAll(By.directive(DatePicker))
      .map((picker) => picker.componentInstance as DatePicker);

    from.value.set('2026-11-01');
    to.value.set('2026-11-30');
    await settle(fixture);

    expect(backend.callsOf('ToolsGetUsageAgent').at(-1)!.variables).toEqual({
      id: 'agent-1',
      from: '2026-11-01T00:00:00.000Z',
      to: '2026-12-01T00:00:00.000Z',
    });
  });

  it('asks nothing for a period that ends before it starts', async () => {
    const { fixture, backend } = await setup();
    const from = fixture.debugElement.query(By.directive(DatePicker))
      .componentInstance as DatePicker;

    from.value.set('2026-12-31');
    await settle(fixture);

    expect(backend.callsOf('ToolsGetUsageAgent')).toHaveLength(1);
    expect(textOf(root(fixture))).toContain('Choose a start date');
  });

  it('shows one row per version with its figures', async () => {
    const { fixture } = await setup();

    expect(
      Array.from(root(fixture).querySelectorAll('tbody tr')).map((row) =>
        Array.from(row.querySelectorAll('td')).map(textOf),
      ),
    ).toEqual([
      ['2.0', '310', '9', '1,250 ms', '4,100 ms', '1,200,000', '45,000'],
      ['2.1', '1', '0', '—', '—', '10', '5'],
    ]);
  });

  it('shows the monthly limit with what is consumed', async () => {
    const { fixture } = await setup();
    const element = root(fixture);

    expect(text(element, 'month-tokens')).toBe('2,500');
    expect(text(element, 'month-limit')).toBe('10,000');
    expect(element.querySelector('hlm-progress')!.getAttribute('aria-valuenow')).toBe('2500');
    expect(textOf(element)).not.toContain('Limit reached');
  });

  it('says "No limit" for an agent without one', async () => {
    const { fixture } = await setup(usage({ monthlyTokenLimit: null }));
    const element = root(fixture);

    expect(text(element, 'month-limit')).toBe('No limit');
    expect(element.querySelector('hlm-progress')).toBeNull();
  });

  it('says that the limit is reached, a limit of zero included', async () => {
    const { fixture } = await setup(
      usage({ monthTokens: 0, monthlyTokenLimit: 0, isLimitReached: true }),
    );
    const element = root(fixture);

    expect(text(element, 'month-limit')).toBe('0');
    expect(textOf(element)).toContain('Limit reached');
  });

  it('asks again when the settings of the agent change', async () => {
    const { fixture, backend } = await setup();

    fixture.componentRef.setInput('revision', 1);
    await settle(fixture);

    expect(backend.callsOf('ToolsGetUsageAgent')).toHaveLength(2);
  });
});
