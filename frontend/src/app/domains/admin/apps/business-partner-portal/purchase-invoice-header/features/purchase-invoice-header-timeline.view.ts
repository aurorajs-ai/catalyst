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

/** An event of the invoice trace: the event type says what happened, the entry carries nothing more. */
export interface TraceTimelineEntry extends TimelineEntryBase {
  kind: 'trace';
  eventType: string;
}

/** One action a rule took in a decision, as the rules engine recorded it. */
export interface DecisionAction {
  ruleName: string;
  actionTypeCode: string;
  status: string;
  parameters: TimelineParameter[];
  errorMessage: string | null;
}

/** One condition of a rule: what was compared, against which fact, and how it came out. */
export interface DecisionCondition {
  fieldCode: string;
  operatorCode: string;
  /** The value, or the values joined by a comma for a list operator. */
  operand: string;
  /** The fact as text, null when the field could not be resolved (it is absent from `facts`). */
  fact: string | null;
  hasFact: boolean;
  outcome: string;
  errorMessage: string | null;
}

/** Why a rule did or did not match: every evaluated rule, matched or not. */
export interface DecisionReason {
  ruleName: string;
  isMatched: boolean;
  conditions: DecisionCondition[];
}

/** What the rules engine decided on one evaluation, and why. */
export interface DecisionTimelineEntry extends TimelineEntryBase {
  kind: 'decision';
  /** The entity type of the decision table that decided; null when the relation was not loaded. */
  entityType: string | null;
  /** The actions of the matched rules, in order. */
  actions: DecisionAction[];
  reasons: DecisionReason[];
  /** True when no evaluated rule matched, so there are no actions. */
  isNoRuleMatched: boolean;
}

export type PurchaseInvoiceTimelineEntry =
  StateTimelineEntry | TraceTimelineEntry | DecisionTimelineEntry;

/** Narrowing of the `rules` JSON of a decision, which the rules engine writes. */
interface DecisionRuleJson {
  ruleName?: string;
  isMatched?: boolean;
  conditions?: {
    fieldCode: string;
    operatorCode: string;
    value?: string | null;
    values?: string[] | null;
    outcome: string;
    error?: { message?: string } | null;
  }[];
  actions?: {
    actionTypeCode: string;
    status: string;
    parameters?: Record<string, unknown>;
    error?: { message?: string } | null;
  }[];
}

type InvoiceSources = Pick<
  BusinessPartnerPortalPurchaseInvoiceHeader,
  'stateHistories' | 'traces' | 'decisions'
>;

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

const projectActions = (rules: DecisionRuleJson[]): DecisionAction[] =>
  rules
    .filter((rule) => rule.isMatched)
    .flatMap((rule) =>
      (rule.actions ?? []).map((action) => ({
        ruleName: rule.ruleName ?? '',
        actionTypeCode: action.actionTypeCode,
        status: action.status,
        parameters: Object.entries(action.parameters ?? {}).map(([key, value]) => ({
          key,
          value: parameterValue(value),
        })),
        errorMessage: action.error?.message ?? null,
      })),
    );

const projectReasons = (
  rules: DecisionRuleJson[],
  facts: Record<string, unknown>,
): DecisionReason[] =>
  rules.map((rule) => ({
    ruleName: rule.ruleName ?? '',
    isMatched: !!rule.isMatched,
    conditions: (rule.conditions ?? []).map((condition) => {
      const hasFact = Object.hasOwn(facts, condition.fieldCode);
      return {
        fieldCode: condition.fieldCode,
        operatorCode: condition.operatorCode,
        operand: condition.values ? condition.values.join(', ') : (condition.value ?? ''),
        fact: hasFact ? parameterValue(facts[condition.fieldCode]) : null,
        hasFact,
        outcome: condition.outcome,
        errorMessage: condition.error?.message ?? null,
      };
    }),
  }));

const instantOf = (at: string): number => {
  const time = new Date(at).getTime();
  return Number.isNaN(time) ? 0 : time;
};

/**
 * Everything that happened to an invoice as ONE list, newest first: the state moves the
 * automation state machine recorded, the events of the invoice trace and the decisions of the
 * rules engine. Reads the already loaded invoice, no fetching. Rows sharing an instant keep their
 * write order through `rowId`.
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
    ordered.push({
      rowId: trace.rowId ?? 0,
      entry: {
        kind: 'trace',
        id: trace.id,
        at: trace.createdAt ?? '',
        isSystem: !trace.accountId,
        author: authorOf(trace.accountId, trace.account),
        eventType: trace.eventType,
      },
    });
  }

  for (const decision of invoice?.decisions ?? []) {
    if (!decision) continue;
    const rules = (decision.rules ?? []) as DecisionRuleJson[];
    const actions = projectActions(rules);
    ordered.push({
      rowId: decision.rowId ?? 0,
      entry: {
        kind: 'decision',
        id: decision.id,
        at: decision.createdAt ?? '',
        isSystem: !decision.accountId,
        author: authorOf(decision.accountId, decision.account),
        entityType: decision.entity?.entityType ?? null,
        actions,
        reasons: projectReasons(rules, (decision.facts ?? {}) as Record<string, unknown>),
        isNoRuleMatched: !rules.some((rule) => rule.isMatched),
      },
    });
  }

  return ordered
    .sort((a, b) => instantOf(b.entry.at) - instantOf(a.entry.at) || b.rowId - a.rowId)
    .map(({ entry }) => entry);
}
