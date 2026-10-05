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
    toState: { id: 's-1', name: 'Received', color: '#10b981' },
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
          fromState: { id: 's-1', name: 'Received', color: '#10b981' },
          toState: { id: 's-2', name: 'In review', color: null },
          isAutomatic: true,
          accountId: null,
        }),
      ],
    });

    expect(entry).toMatchObject({
      kind: 'state',
      isAutomatic: true,
      isSystem: true,
      fromState: { name: 'Received', color: '#10b981' },
      toState: { name: 'In review', color: null },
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
});
