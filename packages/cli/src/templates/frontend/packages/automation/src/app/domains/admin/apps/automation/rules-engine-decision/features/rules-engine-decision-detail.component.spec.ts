import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BreadcrumbService, formatIsoDateTime } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import scopeEn from '../../../../../../../../public/i18n/automation/en.json';
import rootEn from '../../../../../../../../public/i18n/en.json';
import navigationEn from '../../../../../../../../public/i18n/navigation/en.json';
import RulesEngineDecisionDetailComponent from './rules-engine-decision-detail.component';

const CREATED_AT = '2026-12-14T10:30:00Z';

const decision = (overrides: Record<string, unknown> = {}) => ({
  id: 'decision-1',
  itemId: 'I-1',
  createdAt: CREATED_AT,
  entity: { label: 'FixtureStatefulItem' },
  account: { email: 'ana@example.com' },
  stoppedAtRuleId: 'rule-2',
  facts: { CODE: 'B-2', CHANNEL: null, LINES: ['A', 'B'] },
  rules: [
    {
      ruleId: 'rule-1',
      ruleName: 'Hold unknown codes',
      priority: 10,
      isMatched: false,
      conditions: [
        { fieldCode: 'CODE', operatorCode: 'EQUALS', value: 'A-1', outcome: 'not-held' },
      ],
      actions: [],
    },
    {
      ruleId: 'rule-2',
      ruleName: 'Stop on lines',
      priority: 20,
      isMatched: true,
      conditions: [
        { fieldCode: 'LINES', operatorCode: 'IN', values: ['A', 'Z'], outcome: 'held' },
        {
          fieldCode: 'MISSING',
          operatorCode: 'EQUALS',
          value: 'x',
          outcome: 'error',
          error: { code: 'FIELD_NOT_RESOLVED', message: 'Field MISSING could not be resolved' },
        },
      ],
      actions: [
        {
          actionTypeCode: 'HOLD',
          sort: 1,
          parameters: { reason: 'blocked' },
          status: 'failed',
          error: { code: 'ACTION_FAILED', message: 'boom' },
        },
        {
          actionTypeCode: 'APPROVE',
          sort: 2,
          parameters: {},
          status: 'excluded',
          error: { code: 'ACTION_EXCLUDED', message: 'excluded by HOLD' },
        },
      ],
    },
  ],
  ...overrides,
});

const render = async (item: unknown) => {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { en: { ...rootEn, automation: scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [
      provideRouter([]),
      BreadcrumbService,
      { provide: ActivatedRoute, useValue: { snapshot: { data: { item } } } },
    ],
  });
  const fixture = TestBed.createComponent(RulesEngineDecisionDetailComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
};

const text = (node: Element | null) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
const ruleSection = (root: HTMLElement, ruleId: string) =>
  root.querySelector<HTMLElement>(`[data-rule="${ruleId}"]`)!;

describe('RulesEngineDecisionDetailComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  // The site header translates crumbs with the `navigation` scope only: a key of the `automation`
  // scope shows raw when the detail is the first screen loaded (a reload of its address).
  it('builds its breadcrumb from navigation keys that exist', async () => {
    await render(decision());

    const crumbs = TestBed.inject(BreadcrumbService).items();
    expect(crumbs.length).toBeGreaterThan(0);
    for (const { translation } of crumbs) {
      expect(translation).toMatch(/^navigation\./);
      expect(navigationEn).toHaveProperty([translation.replace(/^navigation\./, '')]);
    }
  });

  it('shows the date, entity, item and account of the decision', async () => {
    const root = await render(decision());

    const summary = text(root.querySelector('[data-section="summary"]'));
    expect(summary).toContain(formatIsoDateTime(CREATED_AT));
    expect(summary).toContain('FixtureStatefulItem');
    expect(summary).toContain('I-1');
    expect(summary).toContain('ana@example.com');
  });

  it('shows every fact, a null fact as having no value and a list with all its elements', async () => {
    const root = await render(decision());

    const facts = Array.from(root.querySelectorAll('[data-section="facts"] tbody tr')).map(text);
    expect(facts).toEqual(['CODE B-2', 'CHANNEL No value', 'LINES A, B']);
  });

  it('lists every rule, matched or not, in recorded order', async () => {
    const root = await render(decision());

    const rules = Array.from(root.querySelectorAll('[data-rule]'));
    expect(rules.map((rule) => text(rule.querySelector('h3')))).toEqual([
      'Hold unknown codes',
      'Stop on lines',
    ]);
    expect(text(ruleSection(root, 'rule-1'))).toContain('Not matched');
    expect(text(ruleSection(root, 'rule-2'))).toContain('Matched');
    expect(text(ruleSection(root, 'rule-1'))).toContain('10');
  });

  it('explains a condition that did not hold with its operand and the fact it read', async () => {
    const root = await render(decision());

    const row = text(ruleSection(root, 'rule-1').querySelector('tbody tr'));
    expect(row).toContain('CODE');
    expect(row).toContain('EQUALS');
    expect(row).toContain('A-1');
    expect(row).toContain('B-2');
    expect(row).toContain('Not held');
  });

  it('shows a failed condition with its message and its fact as not resolved', async () => {
    const root = await render(decision());

    const row = text(ruleSection(root, 'rule-2').querySelectorAll('tbody tr')[1]);
    expect(row).toContain('Error');
    expect(row).toContain('Field MISSING could not be resolved');
    expect(row).toContain('Not resolved');
  });

  it('joins the values of a list operator', async () => {
    const root = await render(decision());

    const row = text(ruleSection(root, 'rule-2').querySelectorAll('tbody tr')[0]);
    expect(row).toContain('A, Z');
    expect(row).toContain('A, B');
  });

  it('marks the rule the evaluation stopped at and no other', async () => {
    const root = await render(decision());

    expect(root.querySelectorAll('[data-testid="stop-marker"]')).toHaveLength(1);
    expect(ruleSection(root, 'rule-2').querySelector('[data-testid="stop-marker"]')).not.toBeNull();
  });

  it('marks no rule when the evaluation did not stop', async () => {
    const root = await render(decision({ stoppedAtRuleId: null }));

    expect(root.querySelectorAll('[data-testid="stop-marker"]')).toHaveLength(0);
  });

  it('lists the actions of a rule with parameters, translated status and message', async () => {
    const root = await render(decision());

    const actions = Array.from(
      ruleSection(root, 'rule-2').querySelectorAll('[data-section="actions"] tbody tr'),
    ).map(text);
    expect(actions[0]).toContain('HOLD');
    expect(actions[0]).toContain('reason');
    expect(actions[0]).toContain('blocked');
    expect(actions[0]).toContain('Failed');
    expect(actions[0]).toContain('boom');
    expect(actions[1]).toContain('APPROVE');
    expect(actions[1]).toContain('Excluded');
    expect(actions[1]).toContain('excluded by HOLD');
  });

  it('shows that a rule without actions has none', async () => {
    const root = await render(decision());

    const section = ruleSection(root, 'rule-1');
    expect(section.querySelector('[data-section="actions"] table')).toBeNull();
    expect(text(section)).toContain('No actions recorded');
  });

  it('shows an unknown outcome or status as recorded', async () => {
    const root = await render(
      decision({
        rules: [
          {
            ruleId: 'rule-9',
            ruleName: 'Future rule',
            isMatched: true,
            conditions: [
              { fieldCode: 'CODE', operatorCode: 'EQUALS', value: 'x', outcome: 'skipped' },
            ],
            actions: [{ actionTypeCode: 'HOLD', parameters: {}, status: 'queued' }],
          },
        ],
      }),
    );

    const section = text(ruleSection(root, 'rule-9'));
    expect(section).toContain('skipped');
    expect(section).toContain('queued');
  });

  it('offers a link back to the list and no write control', async () => {
    const root = await render(decision());

    expect(root.querySelector('a[href="/automation/rules-engine-decision"]')).not.toBeNull();
    expect(root.querySelectorAll('button')).toHaveLength(0);
    expect(root.querySelectorAll('input, textarea, select, form')).toHaveLength(0);
  });

  it('shows a decision recorded with no account', async () => {
    const root = await render(decision({ account: null }));

    const summary = text(root.querySelector('[data-section="summary"]'));
    expect(summary).toContain('FixtureStatefulItem');
    expect(summary).not.toContain('ana@example.com');
  });
});
