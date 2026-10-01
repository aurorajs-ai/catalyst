import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** Minimal shape of an item the engine evaluates: it only needs the item's id. */
export type AutomationRulesEngineItem = { id: string };

/** Mailbox of a destination code, as an action receives it. */
export interface AutomationRulesEngineMailboxSnapshot {
  id: string;
  name: string;
  email: string;
}

/** A destination code with its distinct mailboxes. */
export interface AutomationRulesEngineDestinationSnapshot {
  code: string;
  name: string;
  mailboxes: AutomationRulesEngineMailboxSnapshot[];
}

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
  destinations: {
    findByCode(code: string): Promise<AutomationRulesEngineDestinationSnapshot | null>;
    findByField(fieldCode: string): Promise<AutomationRulesEngineDestinationSnapshot | null>;
  };
}

export interface AutomationRulesEngineFieldDeclaration<TItem> {
  code: string;
  label: string;
  /**
   * Reads the fact. A field whose value an earlier action of the same evaluation can change must be
   * read from persisted state through `options` (they carry the run's transaction), not from the
   * in-memory `item`, which the engine never mutates.
   */
  resolve(item: TItem, options: RepositoryOptions): unknown | Promise<unknown>;
}

export interface AutomationRulesEngineActionDeclaration<TItem> {
  /** `MOVE_TO_STATE` is reserved for the engine. */
  code: string;
  label: string;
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
