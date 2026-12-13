import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** Minimal shape of an item the engine evaluates: it only needs the item's id. */
export type AutomationRulesEngineItem = { id: string };

/**
 * Type of the value a field exposes and of a condition's value. Values are always codes or text:
 * a `BOOLEAN` field is compared as the text `'true'` or `'false'`.
 */
export type AutomationRulesEngineValueType =
  'TEXT' | 'NUMBER' | 'OPTIONS' | 'REFERENCE' | 'BOOLEAN';

/**
 * Type of an action parameter: the value types plus a list of e-mail addresses and a text whose
 * line breaks are part of the value (`MULTILINE_TEXT`). `BOOLEAN` is a field type only, no action
 * takes a yes/no parameter. `MULTILINE_TEXT` is a parameter type only: it stays out of
 * `AutomationRulesEngineValueType` so condition values keep their single-line control.
 */
export type AutomationRulesEngineParameterType =
  Exclude<AutomationRulesEngineValueType, 'BOOLEAN'> | 'EMAIL_LIST' | 'MULTILINE_TEXT';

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
 * made through it rolls back alone when the action throws. `facts` is memoised on the first read of
 * each field: a field a condition already read returns the value the conditions saw, never the
 * effect of an action of the same step. A field first read by an action resolves at that moment, so
 * it sees the effects of the actions applied before it. An action that needs the current persisted
 * state of a field the conditions read goes through `options`.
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
  /**
   * The field resolves to the list of positions of a document (invoice lines, say) and a condition
   * holds when ANY position satisfies it. `resolve` must then return an array.
   */
  isLine?: boolean;
  /** Required when `valueType` is `OPTIONS` or `REFERENCE`, forbidden otherwise. */
  options?: AutomationRulesEngineOptionsResolver;
  /**
   * Reads the fact. Within one step every fact is frozen: it is resolved once and no action of the
   * step changes what a condition sees. A field whose value an action can change must be read from
   * persisted state through `options` (they carry the run's transaction), not from the in-memory
   * `item`, which the engine never mutates: persisted reads are what a LATER step (another
   * `evaluate` call) sees.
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
  /**
   * Action type codes that exclude this action: when any OTHER action of one of those types is
   * collected in the same step, this one does not run and is reported `excluded`, whatever the
   * outcome of the excluding action. The engine infers none; only what is declared here applies.
   */
  excludes?: readonly string[];
  /** Returning means the action succeeded (the output is carried back); throwing means it failed. */
  execute(
    context: AutomationRulesEngineActionContext<TItem>,
  ): Promise<Record<string, unknown> | void>;
}

/**
 * Opts an entity in to the built-in `MOVE_TO_STATE` for ONE state field; the consumer keeps owning
 * that column. `field` is the same string the machine was registered with (`entityType` + `field`
 * identify it) and the consumer always declares it: nothing is inferred.
 */
export interface AutomationRulesEngineStateBindingDeclaration<TItem> {
  field: string;
  readStateId(item: TItem): string;
  writeStateId(itemId: string, stateId: string, options: RepositoryOptions): Promise<void>;
}

export interface AutomationRulesEngineEntityDeclaration<
  TItem extends AutomationRulesEngineItem = AutomationRulesEngineItem,
> {
  /** The same string as the item's state machines `entityType`, when it has any. */
  entityType: string;
  label: string;
  fields: AutomationRulesEngineFieldDeclaration<TItem>[];
  actions: AutomationRulesEngineActionDeclaration<TItem>[];
  /**
   * One binding per state field the entity opted in with; `field` is unique across the list and the
   * list is never empty (omit it to opt out).
   */
  stateMachines?: AutomationRulesEngineStateBindingDeclaration<TItem>[];
}

/** How many operands an operator takes: none, one `value` or a list of `values`. */
export const AUTOMATION_RULES_ENGINE_VALUE_KIND = {
  NONE: 'NONE',
  SINGLE: 'SINGLE',
  LIST: 'LIST',
} as const;

export type AutomationRulesEngineValueKind =
  (typeof AUTOMATION_RULES_ENGINE_VALUE_KIND)[keyof typeof AUTOMATION_RULES_ENGINE_VALUE_KIND];

/** The operand columns of a condition row, as stored: the one its operator does not take is `null`. */
export interface AutomationRulesEngineOperand {
  value: string | null;
  values: readonly string[] | null;
}

export interface AutomationRulesEngineOperatorDeclaration {
  code: string;
  label: string;
  valueKind: AutomationRulesEngineValueKind;
  /**
   * The field value types the operator accepts. Required, never inferred: the save rejects a
   * condition column whose operator does not list its field's type, and the panel offers only the
   * operators that list it.
   */
  valueTypes: AutomationRulesEngineValueType[];
  evaluate(fact: unknown, operand: AutomationRulesEngineOperand): boolean;
}
