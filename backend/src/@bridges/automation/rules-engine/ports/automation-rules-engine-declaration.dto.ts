import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** Minimal shape of an item the engine evaluates: it only needs the item's id. */
export type AutomationRulesEngineItem = { id: string };

/** Type of the value a field exposes and of a condition's value. Values are always codes or text. */
export type AutomationRulesEngineValueType = 'TEXT' | 'NUMBER' | 'OPTIONS' | 'REFERENCE';

/** Type of an action parameter: the value types plus a list of e-mail addresses. */
export type AutomationRulesEngineParameterType = AutomationRulesEngineValueType | 'EMAIL_LIST';

/** One selectable value: the stored `code` and the text a person reads. */
export interface AutomationRulesEngineOption {
  code: string;
  label: string;
}

/** What the engine asks a resolver: a search text or a list of codes, never more than `limit`. */
export interface AutomationRulesEngineOptionsQuery {
  search?: string;
  codes?: string[];
  limit: number;
}

/**
 * Answered by the consumer's own code and data. Returns only `{ code, label }`: anything else the
 * consumer holds about the option must not leave through this port.
 */
export type AutomationRulesEngineOptionsResolver = (
  query: AutomationRulesEngineOptionsQuery,
) => Promise<AutomationRulesEngineOption[]>;

/**
 * What an action handler receives. `options` carries the savepoint of THIS action, so every write
 * made through it rolls back alone when the action throws. `facts` is the run's memo: a field read
 * here is the same value the conditions saw until a rule that acted refreshes it.
 */
export interface AutomationRulesEngineActionContext<TItem> {
  entityType: string;
  item: TItem;
  /** The action row's jsonb parameters, `{}` when it has none. */
  parameters: Record<string, unknown>;
  options: RepositoryOptions;
  facts: { get(fieldCode: string): Promise<unknown> };
}

export interface AutomationRulesEngineFieldDeclaration<TItem> {
  code: string;
  label: string;
  valueType: AutomationRulesEngineValueType;
  /** Required when `valueType` is `OPTIONS` or `REFERENCE`, forbidden otherwise. */
  options?: AutomationRulesEngineOptionsResolver;
  /**
   * Reads the fact. A field whose value an earlier action of the same evaluation can change must be
   * read from persisted state through `options` (they carry the run's transaction), not from the
   * in-memory `item`, which the engine never mutates.
   */
  resolve(item: TItem, options: RepositoryOptions): unknown;
}

/** A typed input of an action. Its value is stored in the action row's `parameters`, by `code`. */
export interface AutomationRulesEngineActionParameterDeclaration {
  /** Unique within the action. */
  code: string;
  label: string;
  type: AutomationRulesEngineParameterType;
  required: boolean;
  /** Required when `type` is `OPTIONS` or `REFERENCE`, forbidden otherwise. */
  options?: AutomationRulesEngineOptionsResolver;
}

export interface AutomationRulesEngineActionDeclaration<TItem> {
  /** `MOVE_TO_STATE` is reserved for the engine. */
  code: string;
  label: string;
  parameters?: AutomationRulesEngineActionParameterDeclaration[];
  /** Returning means the action succeeded (the output is carried back); throwing means it failed. */
  execute(
    context: AutomationRulesEngineActionContext<TItem>,
  ): Promise<Record<string, unknown> | void>;
}

/** Opts an entity in to the built-in `MOVE_TO_STATE`; the consumer keeps owning its `stateId`. */
export interface AutomationRulesEngineStateBindingDeclaration<TItem> {
  readStateId(item: TItem): string;
  writeStateId(itemId: string, stateId: string, options: RepositoryOptions): Promise<void>;
}

export interface AutomationRulesEngineEntityDeclaration<
  TItem extends AutomationRulesEngineItem = AutomationRulesEngineItem,
> {
  /** The same string as the item's state machine `entityType`, when it has one. */
  entityType: string;
  label: string;
  fields: AutomationRulesEngineFieldDeclaration<TItem>[];
  actions: AutomationRulesEngineActionDeclaration<TItem>[];
  stateMachine?: AutomationRulesEngineStateBindingDeclaration<TItem>;
}

export interface AutomationRulesEngineOperatorDeclaration {
  code: string;
  label: string;
  requiresValue: boolean;
  evaluate(fact: unknown, value: string | null): boolean;
}
