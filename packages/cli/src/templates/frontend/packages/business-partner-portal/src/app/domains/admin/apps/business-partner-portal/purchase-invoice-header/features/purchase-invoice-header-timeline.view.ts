import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';

/**
 * A state as the badge needs it: the per-locale name map is kept as stored and resolved at render
 * time, so this projection stays pure and a language switch needs no rebuild.
 */
export interface TimelineState {
  nameI18n: Record<string, string>;
  translatedLocales: string[];
  color: string | null;
}

export interface TimelineParameter {
  key: string;
  value: string;
}

/** The person behind a row. Both parts are null when the account no longer exists. */
export interface TimelineAuthor {
  name: string | null;
  username: string | null;
}

interface TimelineEntryBase {
  id: string;
  /** The instant as stored, kept for display; ordering uses its parsed value. */
  at: string;
  /** True when no person acted: no account recorded, or an automatic change. */
  isSystem: boolean;
  /**
   * The person who acted, null for the system. A recorded account that was since deleted gives
   * an author with no name and no username: the row stays a person's, only unnamed.
   */
  author: TimelineAuthor | null;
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
  state:
    | { nameI18n?: unknown; translatedLocales?: string[] | null; color?: string | null }
    | null
    | undefined,
): TimelineState | null =>
  state
    ? {
        nameI18n: (state.nameI18n ?? {}) as Record<string, string>,
        translatedLocales: state.translatedLocales ?? [],
        color: state.color ?? null,
      }
    : null;

const authorOf = (
  accountId: string | null | undefined,
  account: { username?: string | null; user?: { name?: string | null } | null } | null | undefined,
  isAutomatic = false,
): TimelineAuthor | null =>
  !accountId || isAutomatic
    ? null
    : { name: account?.user?.name ?? null, username: account?.username ?? null };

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
        isSystem: !history.accountId || history.isAutomatic,
        author: authorOf(history.accountId, history.account, history.isAutomatic),
        isAutomatic: history.isAutomatic,
        fromState: toState(history.fromState),
        toState: toState(history.toState) ?? { nameI18n: {}, translatedLocales: [], color: null },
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
        author: authorOf(trace.accountId, trace.account),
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
