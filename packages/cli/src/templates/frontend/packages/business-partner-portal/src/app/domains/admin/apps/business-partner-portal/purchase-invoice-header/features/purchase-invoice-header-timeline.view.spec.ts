import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { buildPurchaseInvoiceTimeline } from './purchase-invoice-header-timeline.view';

type Invoice = Pick<BusinessPartnerPortalPurchaseInvoiceHeader, 'stateHistories' | 'traces'>;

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
    eventType: 'RULE_ACTION',
    accountId: null,
    createdAt: '2026-10-01T10:00:00Z',
    detail: {
      ruleName: 'Send to review',
      actionTypeCode: 'MOVE_TO_STATE',
      status: 'succeeded',
      parameters: { stateCode: 'IN_REVIEW' },
      output: { movedTo: 'IN_REVIEW' },
      error: null,
    },
    ...overrides,
  }) as NonNullable<Invoice['traces']>[number];

describe('buildPurchaseInvoiceTimeline', () => {
  it('is empty when the invoice has neither history nor trace', () => {
    expect(buildPurchaseInvoiceTimeline(null)).toEqual([]);
    expect(buildPurchaseInvoiceTimeline({})).toEqual([]);
    expect(buildPurchaseInvoiceTimeline({ stateHistories: [], traces: [] })).toEqual([]);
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

  it('projects a rule action with its rule, action, status and parameters', () => {
    const [entry] = buildPurchaseInvoiceTimeline({ traces: [trace()] });

    expect(entry).toMatchObject({
      kind: 'trace',
      eventType: 'RULE_ACTION',
      isSystem: true,
      ruleName: 'Send to review',
      actionTypeCode: 'MOVE_TO_STATE',
      status: 'succeeded',
      parameters: [{ key: 'stateCode', value: 'IN_REVIEW' }],
      errorMessage: null,
    });
  });

  it('surfaces the error message of a failed action', () => {
    const [entry] = buildPurchaseInvoiceTimeline({
      traces: [
        trace({
          detail: {
            ruleName: 'Notify',
            actionTypeCode: 'SEND_NOTICE',
            status: 'failed',
            parameters: {},
            output: null,
            error: { code: 'ACTION_FAILED', message: 'mailbox not found' },
          },
        }),
      ],
    });

    expect(entry).toMatchObject({
      status: 'failed',
      errorMessage: 'mailbox not found',
      parameters: [],
    });
  });

  it('renders non-text parameter values as JSON', () => {
    const [entry] = buildPurchaseInvoiceTimeline({
      traces: [
        trace({
          detail: {
            ruleName: 'r',
            actionTypeCode: 'a',
            status: 'succeeded',
            parameters: { days: 2, codes: ['A', 'B'] },
          },
        }),
      ],
    });

    expect(entry).toMatchObject({
      parameters: [
        { key: 'days', value: '2' },
        { key: 'codes', value: '["A","B"]' },
      ],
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

    it('exposes the name and username of the account behind a rule action', () => {
      const [entry] = buildPurchaseInvoiceTimeline({
        traces: [trace({ accountId: 'acc-1', account })],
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
      });

      expect(entries.map((entry) => entry.isSystem)).toEqual([true, true]);
      expect(entries.map((entry) => entry.author)).toEqual([null, null]);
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
        traces: [trace({ id: 't-gone', accountId: 'acc-gone', account: null })],
      });

      expect(entries).toHaveLength(2);
      for (const entry of entries) {
        expect(entry.isSystem).toBe(false);
        expect(entry.author).toEqual({ name: null, username: null });
      }
    });
  });
});
