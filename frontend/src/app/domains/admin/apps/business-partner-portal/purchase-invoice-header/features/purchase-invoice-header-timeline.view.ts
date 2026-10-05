import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';

export interface TimelineState {
  name: string;
  color: string | null;
}

export interface TimelineParameter {
  key: string;
  value: string;
}

interface TimelineEntryBase {
  id: string;
  /** The instant as stored, kept for display; ordering uses its parsed value. */
  at: string;
  /** True when no account acted: the account is not a relation, so only its absence is known. */
  isSystem: boolean;
}

/** A move of the invoice between states, from the automation state machine history. */
export interface StateTimelineEntry extends TimelineEntryBase {
  kind: 'state';
  isAutomatic: boolean;
  fromState: TimelineState | null;
  toState: TimelineState;
}

/** An event of the invoice trace. Today only `RULE_ACTION`, whose detail the recorder writes. */
export interface TraceTimelineEntry extends TimelineEntryBase {
  kind: 'trace';
  eventType: string;
  ruleName: string | null;
  actionTypeCode: string | null;
  status: string | null;
  parameters: TimelineParameter[];
  errorMessage: string | null;
}

export type PurchaseInvoiceTimelineEntry = StateTimelineEntry | TraceTimelineEntry;

/** Narrowing of the `detail` JSON scalar, whose shape the event type fixes. */
interface RuleActionDetail {
  ruleName?: string;
  actionTypeCode?: string;
  status?: string;
  parameters?: Record<string, unknown>;
  error?: { message?: string } | null;
}

type InvoiceSources = Pick<BusinessPartnerPortalPurchaseInvoiceHeader, 'stateHistories' | 'traces'>;

const toState = (
  state: { name?: string | null; color?: string | null } | null | undefined,
): TimelineState | null => (state ? { name: state.name ?? '', color: state.color ?? null } : null);

const parameterValue = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value);

const instantOf = (at: string): number => {
  const time = new Date(at).getTime();
  return Number.isNaN(time) ? 0 : time;
};

/**
 * Everything that happened to an invoice as ONE list, newest first: the state moves the
 * automation state machine recorded and the events of the invoice trace. Reads the already
 * loaded invoice, no fetching. Rows sharing an instant (the actions of one rules-engine run)
 * keep their write order through `rowId`.
 */
export function buildPurchaseInvoiceTimeline(
  invoice: InvoiceSources | null | undefined,
): PurchaseInvoiceTimelineEntry[] {
  const ordered: { entry: PurchaseInvoiceTimelineEntry; rowId: number }[] = [];

  for (const history of invoice?.stateHistories ?? []) {
    if (!history) continue;
    ordered.push({
      rowId: history.rowId ?? 0,
      entry: {
        kind: 'state',
        id: history.id,
        at: history.createdAt ?? '',
        isSystem: !history.accountId,
        isAutomatic: history.isAutomatic,
        fromState: toState(history.fromState),
        toState: toState(history.toState) ?? { name: '', color: null },
      },
    });
  }

  for (const trace of invoice?.traces ?? []) {
    if (!trace) continue;
    const detail = (trace.detail ?? {}) as RuleActionDetail;
    ordered.push({
      rowId: trace.rowId ?? 0,
      entry: {
        kind: 'trace',
        id: trace.id,
        at: trace.createdAt ?? '',
        isSystem: !trace.accountId,
        eventType: trace.eventType,
        ruleName: detail.ruleName ?? null,
        actionTypeCode: detail.actionTypeCode ?? null,
        status: detail.status ?? null,
        parameters: Object.entries(detail.parameters ?? {}).map(([key, value]) => ({
          key,
          value: parameterValue(value),
        })),
        errorMessage: detail.error?.message ?? null,
      },
    });
  }

  return ordered
    .sort((a, b) => instantOf(b.entry.at) - instantOf(a.entry.at) || b.rowId - a.rowId)
    .map(({ entry }) => entry);
}
