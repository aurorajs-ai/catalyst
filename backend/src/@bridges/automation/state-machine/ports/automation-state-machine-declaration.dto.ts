/**
 * What a consumer declares at boot through `IAutomationStateMachineRegistrar.register`. Plain data, no
 * `automation` internals: the consumer names states and categories by CODE, never by id.
 *
 * Entity, categories and `minimumStates` are ensured on every boot (a CODE property: consumer code
 * reasons on those categories and targets those states). `initialConfiguration` is seeded ONCE,
 * when the machine did not exist, and belongs to the client afterwards.
 */
export interface AutomationStateMachineCategoryDeclaration {
  /** Machine-scoped code the consumer's code and query filters reference (for example `ERROR`). */
  code: string;
  label: string;
  sort?: number;
}

export interface AutomationStateMachineStateDeclaration {
  /** Machine-scoped code, unique across `minimumStates` and `initialConfiguration.states`. */
  code: string;
  /** Name per locale (for example `{ es: 'Recibido', en: 'Received' }`), seeded once with the state row. */
  nameI18n: Record<string, string>;
  /** Code of a category declared in the same declaration. */
  categoryCode: string;
  color?: string;
  sort?: number;
  /** Exactly one state across `minimumStates` and `initialConfiguration.states` sets it. */
  isInitial?: boolean;
}

export interface AutomationStateMachineTransitionDeclaration {
  fromCode: string;
  toCode: string;
  isAutomatic: boolean;
  /** iam role ids authorized to run a manual transition. Empty or absent: nobody (fail-closed). */
  roleIds?: string[];
}

export interface AutomationStateMachineDeclaration {
  /** Aggregate name of the consuming entity (for example `FixtureStatefulItem`). */
  entityType: string;
  /**
   * Column of the consuming entity that stores this machine's state (for example `stateId`). Never
   * inferred: the consumer always declares it. `entityType` + `field` identify the machine, so one
   * entity can register several, one per field.
   */
  field: string;
  label: string;
  categories: AutomationStateMachineCategoryDeclaration[];
  /** States the consumer's code depends on: never deletable, category immutable. */
  minimumStates: AutomationStateMachineStateDeclaration[];
  initialConfiguration?: {
    states: AutomationStateMachineStateDeclaration[];
    transitions: AutomationStateMachineTransitionDeclaration[];
  };
}
