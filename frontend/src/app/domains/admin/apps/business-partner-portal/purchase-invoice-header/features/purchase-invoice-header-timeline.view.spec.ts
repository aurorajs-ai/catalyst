import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { buildPurchaseInvoiceTimeline } from './purchase-invoice-header-timeline.view';

type Invoice = Pick<
  BusinessPartnerPortalPurchaseInvoiceHeader,
  'stateHistories' | 'traces' | 'decisions'
>;

const history = (
  overrides: Record<string, unknown> = {},
): NonNullable<Invoice['stateHistories']>[number] =>
  ({
    id: 'h-1',
    rowId: 1,
    isAutomatic: false,
    accountId: 'acc-1',
    createdAt: '2026-10-01T10:00:00Z',
    fromState: null,
    toState: { id: 's-1', nameI18n: { en: 'Received' }, color: '#10b981' },
    ...overrides,
  }) as NonNullable<Invoice['stateHistories']>[number];

const trace = (overrides: Record<string, unknown> = {}): NonNullable<Invoice['traces']>[number] =>
  ({
    id: 't-1',
    rowId: 1,
    eventType: 'SUPPLIER_TIN_MISMATCH',
    accountId: null,
    createdAt: '2026-10-01T10:00:00Z',
    detail: { readTin: 'B123', supplierTin: 'B456' },
    ...overrides,
  }) as NonNullable<Invoice['traces']>[number];

const action = (overrides: Record<string, unknown> = {}) => ({
  actionId: 'a-1',
  actionTypeCode: 'MOVE_TO_STATE',
  sort: 1,
  status: 'succeeded',
  parameters: { stateCode: 'IN_REVIEW' },
  ...overrides,
});

const condition = (overrides: Record<string, unknown> = {}) => ({
  conditionId: 'c-1',
  fieldCode: 'TOTAL_AMOUNT',
  operatorCode: 'GREATER_THAN',
  value: '1000',
  values: null,
  outcome: 'held',
  ...overrides,
});

const rule = (overrides: Record<string, unknown> = {}) => ({
  ruleId: 'r-1',
  definitionId: 'd-1',
  definitionRowId: 'dr-1',
  ruleName: 'Send to review',
  priority: 10,
  isMatched: true,
  conditions: [condition()],
  actions: [action()],
  ...overrides,
});

const decision = (
  overrides: Record<string, unknown> = {},
): NonNullable<Invoice['decisions']>[number] =>
  ({
    id: 'd-1',
    rowId: 1,
    accountId: null,
    createdAt: '2026-10-01T10:00:00Z',
    entity: { id: 'e-1', entityType: 'BusinessPartnerPortalPurchaseInvoiceHeader' },
    facts: { TOTAL_AMOUNT: 1500 },
    rules: [rule()],
    ...overrides,
  }) as NonNullable<Invoice['decisions']>[number];

describe('buildPurchaseInvoiceTimeline', () => {
  it('is empty when the invoice has neither history nor trace', () => {
    expect(buildPurchaseInvoiceTimeline(null)).toEqual([]);
    expect(buildPurchaseInvoiceTimeline({})).toEqual([]);
    expect(buildPurchaseInvoiceTimeline({ stateHistories: [], traces: [], decisions: [] })).toEqual(
      [],
    );
  });

  it('merges both sources into one list, newest first', () => {
    const entries = buildPurchaseInvoiceTimeline({
      stateHistories: [
        history({ id: 'h-old', createdAt: '2026-10-01T09:00:00Z' }),
        history({ id: 'h-new', createdAt: '2026-10-01T12:00:00Z' }),
      ],
      traces: [trace({ id: 't-mid', createdAt: '2026-10-01T10:30:00Z' })],
    });

    expect(entries.map((entry) => entry.id)).toEqual(['h-new', 't-mid', 'h-old']);
    expect(entries.map((entry) => entry.kind)).toEqual(['state', 'trace', 'state']);
  });

  it('orders rows that share an instant by rowId, newest first', () => {
    const entries = buildPurchaseInvoiceTimeline({
      traces: [
        trace({ id: 't-1', rowId: 1 }),
        trace({ id: 't-3', rowId: 3 }),
        trace({ id: 't-2', rowId: 2 }),
      ],
    });

    expect(entries.map((entry) => entry.id)).toEqual(['t-3', 't-2', 't-1']);
  });

  it('sorts by the real instant, whatever the text format of the timestamp', () => {
    const entries = buildPurchaseInvoiceTimeline({
      stateHistories: [history({ id: 'h-pg', createdAt: '2026-10-01 11:00:00+00' })],
      traces: [trace({ id: 't-iso', createdAt: '2026-10-01T10:30:00Z' })],
    });

    expect(entries.map((entry) => entry.id)).toEqual(['h-pg', 't-iso']);
  });

  it('projects a state entry with its states, mode and author', () => {
    const [entry] = buildPurchaseInvoiceTimeline({
      stateHistories: [
        history({
          fromState: {
            id: 's-1',
            nameI18n: { en: 'Received', es: 'Recibida' },
            translatedLocales: ['en', 'es'],
            color: '#10b981',
          },
          toState: { id: 's-2', nameI18n: { en: 'In review' }, color: null },
          isAutomatic: true,
          accountId: null,
        }),
      ],
    });

    expect(entry).toMatchObject({
      kind: 'state',
      isAutomatic: true,
      isSystem: true,
      // The per-locale map travels untouched: the badge resolves it, so a language switch
      // repaints the timeline without rebuilding it.
      fromState: {
        nameI18n: { en: 'Received', es: 'Recibida' },
        translatedLocales: ['en', 'es'],
        color: '#10b981',
      },
      toState: { nameI18n: { en: 'In review' }, translatedLocales: [], color: null },
    });
  });

  it('keeps a null from-state on entry and marks a manual move as made by an account', () => {
    const [entry] = buildPurchaseInvoiceTimeline({ stateHistories: [history()] });

    expect(entry).toMatchObject({ kind: 'state', fromState: null, isSystem: false });
  });

  it('projects a trace entry with its event type and nothing of the rules engine', () => {
    const [entry] = buildPurchaseInvoiceTimeline({ traces: [trace()] });

    expect(entry).toMatchObject({
      kind: 'trace',
      eventType: 'SUPPLIER_TIN_MISMATCH',
      isSystem: true,
    });
    for (const key of ['ruleName', 'actionTypeCode', 'status', 'parameters', 'errorMessage']) {
      expect(entry).not.toHaveProperty(key);
    }
  });

  describe('decision', () => {
    it('merges the decisions with the other sources, newest first', () => {
      const entries = buildPurchaseInvoiceTimeline({
        stateHistories: [history({ id: 'h-old', createdAt: '2026-10-01T09:00:00Z' })],
        traces: [trace({ id: 't-new', createdAt: '2026-10-01T12:00:00Z' })],
        decisions: [decision({ id: 'd-mid', createdAt: '2026-10-01T10:30:00Z' })],
      });

      expect(entries.map((entry) => entry.id)).toEqual(['t-new', 'd-mid', 'h-old']);
      expect(entries.map((entry) => entry.kind)).toEqual(['trace', 'decision', 'state']);
    });

    it('orders decisions that share an instant by rowId, newest first', () => {
      const entries = buildPurchaseInvoiceTimeline({
        decisions: [decision({ id: 'd-1', rowId: 1 }), decision({ id: 'd-2', rowId: 2 })],
      });

      expect(entries.map((entry) => entry.id)).toEqual(['d-2', 'd-1']);
    });

    it('takes the entity type from the entity relation', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        decisions: [
          decision({
            entity: {
              id: 'e-2',
              entityType: 'BusinessPartnerPortalPurchaseInvoiceSupplierIdentification',
            },
          }),
        ],
      });

      expect(entry).toMatchObject({
        kind: 'decision',
        entityType: 'BusinessPartnerPortalPurchaseInvoiceSupplierIdentification',
      });
    });

    it('lists the actions of the matched rules, with rule, type, status and parameters', () => {
      const [entry] = buildPurchaseInvoiceTimeline({ decisions: [decision()] });

      expect(entry).toMatchObject({
        isNoRuleMatched: false,
        actions: [
          {
            ruleName: 'Send to review',
            actionTypeCode: 'MOVE_TO_STATE',
            status: 'succeeded',
            parameters: [{ key: 'stateCode', value: 'IN_REVIEW' }],
            errorMessage: null,
          },
        ],
      });
    });

    it('leaves the actions of a rule that did not match out, in order across the matched ones', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        decisions: [
          decision({
            rules: [
              rule({ ruleName: 'first', actions: [action({ actionTypeCode: 'A' })] }),
              rule({ ruleName: 'skipped', isMatched: false, actions: [] }),
              rule({
                ruleName: 'third',
                actions: [action({ actionTypeCode: 'B' }), action({ actionTypeCode: 'C' })],
              }),
            ],
          }),
        ],
      });

      expect(entry.kind === 'decision' && entry.actions.map((a) => a.actionTypeCode)).toEqual([
        'A',
        'B',
        'C',
      ]);
    });

    it('surfaces the error message of a failed action and renders non-text parameters as JSON', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        decisions: [
          decision({
            rules: [
              rule({
                actions: [
                  action({
                    status: 'failed',
                    parameters: { days: 2, codes: ['A', 'B'] },
                    error: { code: 'ACTION_FAILED', message: 'mailbox not found' },
                  }),
                ],
              }),
            ],
          }),
        ],
      });

      expect(entry).toMatchObject({
        actions: [
          {
            status: 'failed',
            errorMessage: 'mailbox not found',
            parameters: [
              { key: 'days', value: '2' },
              { key: 'codes', value: '["A","B"]' },
            ],
          },
        ],
      });
    });

    it('lists as reasons every evaluated rule, matched or not, with its conditions', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        decisions: [
          decision({
            rules: [
              rule(),
              rule({
                ruleName: 'Small invoice',
                isMatched: false,
                actions: [],
                conditions: [
                  condition({
                    fieldCode: 'SUPPLIER_COUNTRY',
                    operatorCode: 'IN',
                    value: null,
                    values: ['ES', 'PT'],
                    outcome: 'not-held',
                  }),
                ],
              }),
            ],
            facts: { TOTAL_AMOUNT: 1500, SUPPLIER_COUNTRY: 'FR' },
          }),
        ],
      });

      expect(entry).toMatchObject({
        reasons: [
          {
            ruleName: 'Send to review',
            isMatched: true,
            conditions: [
              {
                fieldCode: 'TOTAL_AMOUNT',
                operatorCode: 'GREATER_THAN',
                operand: '1000',
                fact: '1500',
                outcome: 'held',
                errorMessage: null,
              },
            ],
          },
          {
            ruleName: 'Small invoice',
            isMatched: false,
            conditions: [
              {
                fieldCode: 'SUPPLIER_COUNTRY',
                operand: 'ES, PT',
                fact: 'FR',
                outcome: 'not-held',
              },
            ],
          },
        ],
      });
    });

    it('looks the fact up by field code: null when the field resolved to nothing, absent when it failed', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        decisions: [
          decision({
            facts: { EMPTY_FIELD: null },
            rules: [
              rule({
                conditions: [
                  condition({ fieldCode: 'EMPTY_FIELD' }),
                  condition({
                    fieldCode: 'BROKEN_FIELD',
                    outcome: 'error',
                    error: { code: 'FACT_RESOLUTION_FAILED', message: 'boom' },
                  }),
                ],
              }),
            ],
          }),
        ],
      });

      const conditions = entry.kind === 'decision' ? entry.reasons[0].conditions : [];
      expect(conditions[0]).toMatchObject({ fact: 'null', hasFact: true });
      expect(conditions[1]).toMatchObject({
        fact: null,
        hasFact: false,
        outcome: 'error',
        errorMessage: 'boom',
      });
    });

    it('is a decision with no rule matched when none of the evaluated rules matched', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        decisions: [
          decision({ rules: [rule({ isMatched: false, actions: [] })] }),
          decision({ id: 'd-empty', rowId: 0, rules: [] }),
        ],
      });

      expect(entry).toMatchObject({ isNoRuleMatched: true, actions: [] });
      expect(
        buildPurchaseInvoiceTimeline({ decisions: [decision({ rules: [] })] })[0],
      ).toMatchObject({
        isNoRuleMatched: true,
        reasons: [],
      });
    });
  });

  describe('author', () => {
    const account = { id: 'acc-1', username: 'jdoe', user: { id: 'u-1', name: 'John Doe' } };

    it('exposes the name and username of the account behind a manual state change', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        stateHistories: [history({ account })],
      });

      expect(entry).toMatchObject({
        isSystem: false,
        author: { name: 'John Doe', username: 'jdoe' },
      });
    });

    it('exposes the name and username of the account behind a decision', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        decisions: [decision({ accountId: 'acc-1', account })],
      });

      expect(entry).toMatchObject({
        isSystem: false,
        author: { name: 'John Doe', username: 'jdoe' },
      });
    });

    it('keeps the username when the account has no user profile', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        traces: [
          trace({ accountId: 'acc-1', account: { id: 'acc-1', username: 'svc', user: null } }),
        ],
      });

      expect(entry.author).toEqual({ name: null, username: 'svc' });
    });

    it('is the system, without author, when no account is recorded', () => {
      const entries = buildPurchaseInvoiceTimeline({
        stateHistories: [history({ accountId: null, account: null })],
        traces: [trace({ accountId: null })],
        decisions: [decision({ accountId: null })],
      });

      expect(entries.map((entry) => entry.isSystem)).toEqual([true, true, true]);
      expect(entries.map((entry) => entry.author)).toEqual([null, null, null]);
    });

    it('is the system when the change is automatic, even with an account recorded', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        stateHistories: [history({ isAutomatic: true, account })],
      });

      expect(entry).toMatchObject({ isSystem: true, author: null });
    });

    it('still renders a row whose account was deleted, as a person without name', () => {
      const entries = buildPurchaseInvoiceTimeline({
        stateHistories: [history({ id: 'h-gone', accountId: 'acc-gone', account: null })],
        decisions: [decision({ id: 'd-gone', accountId: 'acc-gone', account: null })],
      });

      expect(entries).toHaveLength(2);
      for (const entry of entries) {
        expect(entry.isSystem).toBe(false);
        expect(entry.author).toEqual({ name: null, username: null });
      }
    });
  });
});
