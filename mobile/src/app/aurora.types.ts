export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = {
  [_ in K]?: never;
};
export type Incremental<T> =
  T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  Any: { input: any; output: any };
  GraphQLBoolean: { input: boolean; output: boolean };
  GraphQLFloat: { input: number; output: number };
  GraphQLISODateTime: { input: string; output: string };
  GraphQLInt: { input: number; output: number };
  GraphQLString: { input: string; output: string };
  GraphQLTimestamp: { input: number; output: number };
  JSON: { input: any; output: any };
  Upload: { input: File; output: File };
};

export type AuditingCreateDataChangeInput = {
  actorId?: InputMaybe<Scalars['GraphQLString']['input']>;
  actorKind?: InputMaybe<AuditingDataChangeActorKindEnum>;
  auditableId?: InputMaybe<Scalars['ID']['input']>;
  correlationId: Scalars['GraphQLString']['input'];
  event: AuditingDataChangeEventEnum;
  id: Scalars['ID']['input'];
  impersonatedBy?: InputMaybe<Scalars['ID']['input']>;
  modelName: Scalars['GraphQLString']['input'];
  modelPath: Scalars['GraphQLString']['input'];
  newValue?: InputMaybe<Scalars['JSON']['input']>;
  oldValue?: InputMaybe<Scalars['JSON']['input']>;
  tenantIds: Array<Scalars['ID']['input']>;
};

export enum AuditingDataChangeActorKindEnum {
  ACCOUNT = 'ACCOUNT',
  ANONYMOUS = 'ANONYMOUS',
  SYSTEM = 'SYSTEM',
}

export enum AuditingDataChangeEventEnum {
  BULK_CREATED = 'BULK_CREATED',
  BULK_DELETED = 'BULK_DELETED',
  BULK_UPDATED = 'BULK_UPDATED',
  CREATED = 'CREATED',
  DELETED = 'DELETED',
  UPDATED = 'UPDATED',
  UPSERTED = 'UPSERTED',
}

export type AuditingUpdateDataChangeByIdInput = {
  actorId?: InputMaybe<Scalars['GraphQLString']['input']>;
  actorKind?: InputMaybe<AuditingDataChangeActorKindEnum>;
  auditableId?: InputMaybe<Scalars['ID']['input']>;
  correlationId?: InputMaybe<Scalars['GraphQLString']['input']>;
  event?: InputMaybe<AuditingDataChangeEventEnum>;
  id: Scalars['ID']['input'];
  impersonatedBy?: InputMaybe<Scalars['ID']['input']>;
  modelName?: InputMaybe<Scalars['GraphQLString']['input']>;
  modelPath?: InputMaybe<Scalars['GraphQLString']['input']>;
  newValue?: InputMaybe<Scalars['JSON']['input']>;
  oldValue?: InputMaybe<Scalars['JSON']['input']>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type AuditingUpdateDataChangesInput = {
  actorId?: InputMaybe<Scalars['GraphQLString']['input']>;
  actorKind?: InputMaybe<AuditingDataChangeActorKindEnum>;
  auditableId?: InputMaybe<Scalars['ID']['input']>;
  correlationId?: InputMaybe<Scalars['GraphQLString']['input']>;
  event?: InputMaybe<AuditingDataChangeEventEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  impersonatedBy?: InputMaybe<Scalars['ID']['input']>;
  modelName?: InputMaybe<Scalars['GraphQLString']['input']>;
  modelPath?: InputMaybe<Scalars['GraphQLString']['input']>;
  newValue?: InputMaybe<Scalars['JSON']['input']>;
  oldValue?: InputMaybe<Scalars['JSON']['input']>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type AutomationCreateRulesEngineActionInput = {
  actionTypeId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  parameters?: InputMaybe<Scalars['JSON']['input']>;
  ruleId: Scalars['ID']['input'];
  sort: Scalars['GraphQLInt']['input'];
};

export type AutomationCreateRulesEngineActionTypeInput = {
  code: Scalars['GraphQLString']['input'];
  entityId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  label: Scalars['GraphQLString']['input'];
};

export type AutomationCreateRulesEngineConditionInput = {
  fieldId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  operatorId: Scalars['ID']['input'];
  ruleId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
  values?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type AutomationCreateRulesEngineDecisionInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  contentHash: Scalars['GraphQLString']['input'];
  entityId: Scalars['ID']['input'];
  facts: Scalars['JSON']['input'];
  id: Scalars['ID']['input'];
  itemId: Scalars['ID']['input'];
  rules: Scalars['JSON']['input'];
  stoppedAtRuleId?: InputMaybe<Scalars['ID']['input']>;
};

export type AutomationCreateRulesEngineDefinitionCellInput = {
  columnId: Scalars['ID']['input'];
  definitionRowId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  parameters?: InputMaybe<Scalars['JSON']['input']>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
  values?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type AutomationCreateRulesEngineDefinitionColumnInput = {
  actionTypeId?: InputMaybe<Scalars['ID']['input']>;
  allowedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  definitionId: Scalars['ID']['input'];
  fieldId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  kind: AutomationRulesEngineDefinitionColumnKindEnum;
  operatorId?: InputMaybe<Scalars['ID']['input']>;
  sort: Scalars['GraphQLInt']['input'];
};

export type AutomationCreateRulesEngineDefinitionInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  sort: Scalars['GraphQLInt']['input'];
};

export type AutomationCreateRulesEngineDefinitionRowInput = {
  definitionId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isStopsEvaluation: Scalars['GraphQLBoolean']['input'];
  sort: Scalars['GraphQLInt']['input'];
};

export type AutomationCreateRulesEngineEntityInput = {
  entityType: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  label: Scalars['GraphQLString']['input'];
};

export type AutomationCreateRulesEngineFieldInput = {
  code: Scalars['GraphQLString']['input'];
  entityId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  label: Scalars['GraphQLString']['input'];
};

export type AutomationCreateRulesEngineOperatorInput = {
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  label: Scalars['GraphQLString']['input'];
};

export type AutomationCreateRulesEngineRuleInput = {
  definitionId: Scalars['ID']['input'];
  definitionRowId: Scalars['ID']['input'];
  entityId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isStopsEvaluation: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  priority: Scalars['GraphQLInt']['input'];
};

export type AutomationCreateStateMachineCategoryInput = {
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  label: Scalars['GraphQLString']['input'];
  machineId: Scalars['ID']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationCreateStateMachineHistoryInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  fromStateId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  isAutomatic: Scalars['GraphQLBoolean']['input'];
  itemId: Scalars['ID']['input'];
  machineId: Scalars['ID']['input'];
  toStateId: Scalars['ID']['input'];
};

export type AutomationCreateStateMachineMachineInput = {
  entityType: Scalars['GraphQLString']['input'];
  field: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  label: Scalars['GraphQLString']['input'];
};

export type AutomationCreateStateMachineStateInput = {
  categoryId: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isInitial: Scalars['GraphQLBoolean']['input'];
  machineId: Scalars['ID']['input'];
  nameI18n: Scalars['JSON']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationCreateStateMachineTransitionInput = {
  fromStateId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  isAutomatic: Scalars['GraphQLBoolean']['input'];
  machineId: Scalars['ID']['input'];
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  toStateId: Scalars['ID']['input'];
};

export type AutomationCreateStateMachineTransitionRoleInput = {
  roleId: Scalars['ID']['input'];
  stateMachineTransitionId: Scalars['ID']['input'];
};

/**
 * Payload of the options query. Exactly one target: a field (fieldCode) OR one parameter of an action
 * type (actionTypeCode and parameterCode). search filters by text, codes resolves stored codes to
 * their labels; at most 50 options come back.
 */
export type AutomationGetOptionsRulesEngineEntityInput = {
  actionTypeCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  codes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  entityId: Scalars['ID']['input'];
  fieldCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  parameterCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  search?: InputMaybe<Scalars['GraphQLString']['input']>;
};

/**
 * Payload of the definition reorder: every definition id of the entity, in the new order. It must be
 * exactly the current set of the entity, with no missing, repeated or foreign id.
 */
export type AutomationReorderRulesEngineDefinitionInput = {
  definitionIds: Array<Scalars['ID']['input']>;
  entityId: Scalars['ID']['input'];
};

/**
 * Payload of the row reorder: every row id of the definition, in the new order. It must be exactly the
 * current set of the definition, with no missing, repeated or foreign id.
 */
export type AutomationReorderRulesEngineDefinitionRowInput = {
  definitionId: Scalars['ID']['input'];
  rowIds: Array<Scalars['ID']['input']>;
};

export enum AutomationRulesEngineDefinitionColumnKindEnum {
  ACTION = 'ACTION',
  CONDITION = 'CONDITION',
}

export enum AutomationRulesEngineFieldValueTypeEnum {
  BOOLEAN = 'BOOLEAN',
  NUMBER = 'NUMBER',
  OPTIONS = 'OPTIONS',
  REFERENCE = 'REFERENCE',
  TEXT = 'TEXT',
}

export enum AutomationRulesEngineOperatorValueKindEnum {
  LIST = 'LIST',
  NONE = 'NONE',
  SINGLE = 'SINGLE',
}

export enum AutomationRulesEngineOperatorValueTypesEnum {
  BOOLEAN = 'BOOLEAN',
  NUMBER = 'NUMBER',
  OPTIONS = 'OPTIONS',
  REFERENCE = 'REFERENCE',
  TEXT = 'TEXT',
}

/** The value of one row in one column: value for a condition column, parameters for an action column. */
export type AutomationSaveRulesEngineDefinitionCellInput = {
  columnId: Scalars['ID']['input'];
  parameters?: InputMaybe<Scalars['JSON']['input']>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
  values?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

/**
 * A column of the saved definition. A CONDITION column carries fieldId and operatorId, an ACTION
 * column carries actionTypeId; allowedValues restricts the values a condition cell may hold.
 */
export type AutomationSaveRulesEngineDefinitionColumnInput = {
  actionTypeId?: InputMaybe<Scalars['ID']['input']>;
  allowedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  fieldId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  kind: AutomationRulesEngineDefinitionColumnKindEnum;
  operatorId?: InputMaybe<Scalars['ID']['input']>;
};

/**
 * Payload of the save operation: the whole definition, replacing what is stored. The client generates
 * every id (a UUID), so one payload creates or updates. An id missing from the payload is deleted:
 * array order is the stored order (sort) of columns and rows. entityId must equal the stored one when
 * the definition already exists.
 */
export type AutomationSaveRulesEngineDefinitionInput = {
  columns: Array<AutomationSaveRulesEngineDefinitionColumnInput>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  rows: Array<AutomationSaveRulesEngineDefinitionRowInput>;
};

/**
 * A row of the saved definition. A cell absent from cells means any value in a condition column and no
 * action in an action column.
 */
export type AutomationSaveRulesEngineDefinitionRowInput = {
  cells: Array<AutomationSaveRulesEngineDefinitionCellInput>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  /**
   * Whether a matching rule ends the collection: no rule of later priority is evaluated. Required: the
   * save replaces the whole definition, so an omitted flag would silently clear it.
   */
  isStopsEvaluation: Scalars['GraphQLBoolean']['input'];
};

export type AutomationUpdateRulesEngineActionByIdInput = {
  actionTypeId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  parameters?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineActionTypeByIdInput = {
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineActionTypesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineActionsInput = {
  actionTypeId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  parameters?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineConditionByIdInput = {
  fieldId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  operatorId?: InputMaybe<Scalars['ID']['input']>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
  values?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type AutomationUpdateRulesEngineConditionsInput = {
  fieldId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  operatorId?: InputMaybe<Scalars['ID']['input']>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
  values?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type AutomationUpdateRulesEngineDecisionByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  contentHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityId?: InputMaybe<Scalars['ID']['input']>;
  facts?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  itemId?: InputMaybe<Scalars['ID']['input']>;
  rules?: InputMaybe<Scalars['JSON']['input']>;
  stoppedAtRuleId?: InputMaybe<Scalars['ID']['input']>;
};

export type AutomationUpdateRulesEngineDecisionsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  contentHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityId?: InputMaybe<Scalars['ID']['input']>;
  facts?: InputMaybe<Scalars['JSON']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  itemId?: InputMaybe<Scalars['ID']['input']>;
  rules?: InputMaybe<Scalars['JSON']['input']>;
  stoppedAtRuleId?: InputMaybe<Scalars['ID']['input']>;
};

export type AutomationUpdateRulesEngineDefinitionByIdInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineDefinitionCellByIdInput = {
  id: Scalars['ID']['input'];
  parameters?: InputMaybe<Scalars['JSON']['input']>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
  values?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type AutomationUpdateRulesEngineDefinitionCellsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  parameters?: InputMaybe<Scalars['JSON']['input']>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
  values?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type AutomationUpdateRulesEngineDefinitionColumnByIdInput = {
  actionTypeId?: InputMaybe<Scalars['ID']['input']>;
  allowedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  fieldId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  operatorId?: InputMaybe<Scalars['ID']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineDefinitionColumnsInput = {
  actionTypeId?: InputMaybe<Scalars['ID']['input']>;
  allowedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  fieldId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  operatorId?: InputMaybe<Scalars['ID']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineDefinitionRowByIdInput = {
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isStopsEvaluation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineDefinitionRowsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isStopsEvaluation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineDefinitionsInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineEntitiesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineEntityByIdInput = {
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineFieldByIdInput = {
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineFieldsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineOperatorByIdInput = {
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineOperatorsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateRulesEngineRuleByIdInput = {
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isStopsEvaluation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  priority?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateRulesEngineRulesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isStopsEvaluation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  priority?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateStateMachineCategoriesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateStateMachineCategoryByIdInput = {
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateStateMachineHistoriesInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  fromStateId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isAutomatic?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  itemId?: InputMaybe<Scalars['ID']['input']>;
  machineId?: InputMaybe<Scalars['ID']['input']>;
  toStateId?: InputMaybe<Scalars['ID']['input']>;
};

export type AutomationUpdateStateMachineHistoryByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  fromStateId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  isAutomatic?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  itemId?: InputMaybe<Scalars['ID']['input']>;
  machineId?: InputMaybe<Scalars['ID']['input']>;
  toStateId?: InputMaybe<Scalars['ID']['input']>;
};

export type AutomationUpdateStateMachineMachineByIdInput = {
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateStateMachineMachinesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type AutomationUpdateStateMachineStateByIdInput = {
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isInitial?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  nameI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateStateMachineStatesInput = {
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isInitial?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  nameI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type AutomationUpdateStateMachineTransitionByIdInput = {
  fromStateId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  isAutomatic?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  toStateId?: InputMaybe<Scalars['ID']['input']>;
};

export type AutomationUpdateStateMachineTransitionRoleByIdInput = {
  roleId: Scalars['ID']['input'];
  stateMachineTransitionId: Scalars['ID']['input'];
};

export type AutomationUpdateStateMachineTransitionRolesInput = {
  roleId?: InputMaybe<Scalars['ID']['input']>;
  stateMachineTransitionId?: InputMaybe<Scalars['ID']['input']>;
};

export type AutomationUpdateStateMachineTransitionsInput = {
  fromStateId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isAutomatic?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  toStateId?: InputMaybe<Scalars['ID']['input']>;
};

/**
 * Payload of the accept-review operation: the invoice in review with a doubtful document whose
 * reviewer confirms the key fields (supplier invoice number, date and total amount) as read.
 */
export type BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput = {
  id: Scalars['ID']['input'];
};

export type BusinessPartnerPortalBusinessPartnerTenantGroupInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name: Scalars['GraphQLString']['input'];
};

export enum BusinessPartnerPortalBusinessPartnerTypeEnum {
  AFFILIATE = 'AFFILIATE',
  CUSTOMER = 'CUSTOMER',
  OTHER = 'OTHER',
  PARTNER = 'PARTNER',
  SUPPLIER = 'SUPPLIER',
  VENDOR = 'VENDOR',
}

export type BusinessPartnerPortalCreateBusinessPartnerInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  legalEntityIds: Array<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchasesFiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  tenant: BusinessPartnerPortalBusinessPartnerTenantGroupInput;
  tenantId: Scalars['ID']['input'];
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  type: Array<Scalars['GraphQLString']['input']>;
  website?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput = {
  businessPartnerId: Scalars['ID']['input'];
  legalEntityId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalCreateExtractionFieldInput = {
  code: Scalars['GraphQLString']['input'];
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
};

export type BusinessPartnerPortalCreateExtractionTemplateFieldInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  extractionFieldId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  isRequired: Scalars['GraphQLBoolean']['input'];
};

export type BusinessPartnerPortalCreateLegalEntityContactInput = {
  email: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  langId?: InputMaybe<Scalars['ID']['input']>;
  legalEntityId: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  notificationTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type BusinessPartnerPortalCreateLegalEntityExtractionFieldInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  extractionFieldId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  isRequired: Scalars['GraphQLBoolean']['input'];
  legalEntityId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalCreateLegalEntityInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  archiveFileStorageId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  customFieldValues?: InputMaybe<Array<BusinessPartnerPortalLegalEntityCustomFieldValueInput>>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  legalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name: Scalars['GraphQLString']['input'];
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  registrationNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  rowAmountTolerance: Scalars['GraphQLFloat']['input'];
  sendWithAmbiguousTaxes: Scalars['GraphQLBoolean']['input'];
  sendWithUnmatchedTaxes: Scalars['GraphQLBoolean']['input'];
  tin: Scalars['GraphQLString']['input'];
  totalAmountTolerance: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalCreatePartnerAddressInput = {
  addressLine1: Scalars['GraphQLString']['input'];
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId: Scalars['ID']['input'];
  city: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isPrimary: Scalars['GraphQLBoolean']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId: Scalars['ID']['input'];
  type: BusinessPartnerPortalPartnerAddressTypeEnum;
};

export type BusinessPartnerPortalCreatePartnerContactInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId: Scalars['ID']['input'];
  department?: InputMaybe<Scalars['GraphQLString']['input']>;
  email: Scalars['GraphQLString']['input'];
  firstName: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isPrincipal: Scalars['GraphQLBoolean']['input'];
  isUser: Scalars['GraphQLBoolean']['input'];
  lastName: Scalars['GraphQLString']['input'];
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  position?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalCreatePartnerExtractionFieldInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  businessPartnerId: Scalars['ID']['input'];
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  extractionFieldId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  isRequired: Scalars['GraphQLBoolean']['input'];
};

export type BusinessPartnerPortalCreatePartnerPaymentMethodInput = {
  accountHolderName?: InputMaybe<Scalars['GraphQLString']['input']>;
  accountNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  bankName?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId: Scalars['ID']['input'];
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  expirationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  iban?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isPrimary: Scalars['GraphQLBoolean']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  lastUsedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentMethodId: Scalars['ID']['input'];
  routingNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  swiftCode?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalCreatePaymentMethodInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  direction: BusinessPartnerPortalPaymentMethodDirectionEnum;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isAccountNumberRequired: Scalars['GraphQLBoolean']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isRecurringSupported: Scalars['GraphQLBoolean']['input'];
  isRoutingInfoRequired: Scalars['GraphQLBoolean']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type: BusinessPartnerPortalPaymentMethodTypeEnum;
};

export type BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput = {
  approvalNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  customFieldValues?: InputMaybe<
    Array<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput>
  >;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  hasManualTaxAmounts: Scalars['GraphQLBoolean']['input'];
  id: Scalars['ID']['input'];
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  legalEntityLegalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  legalEntityTin?: InputMaybe<Scalars['GraphQLString']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  originalSupplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount: Scalars['GraphQLFloat']['input'];
  paymentMethodId?: InputMaybe<Scalars['ID']['input']>;
  paymentMethodLabel?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  receivedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  registrationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  subtotal: Scalars['GraphQLFloat']['input'];
  supplierAddressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierAddressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierCity?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierCountryCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierDocument?: InputMaybe<BusinessPartnerPortalCreateSupplierDocumentInput>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierLegalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierPostalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierProvince?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierTin?: InputMaybe<Scalars['GraphQLString']['input']>;
  taxAmount: Scalars['GraphQLFloat']['input'];
  totalAmount: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalCreatePurchaseInvoicePositionInput = {
  customFieldValues?: InputMaybe<
    Array<BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueInput>
  >;
  description: Scalars['GraphQLString']['input'];
  discountAmount: Scalars['GraphQLFloat']['input'];
  discountPercent: Scalars['GraphQLFloat']['input'];
  expenseCategory?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber: Scalars['GraphQLInt']['input'];
  positionTotal: Scalars['GraphQLFloat']['input'];
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchaseInvoiceHeaderId: Scalars['ID']['input'];
  quantity: Scalars['GraphQLFloat']['input'];
  subtotal: Scalars['GraphQLFloat']['input'];
  unitPrice: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput = {
  amount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  purchaseInvoicePositionId: Scalars['ID']['input'];
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput = {
  amount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  base?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  purchaseInvoiceHeaderId: Scalars['ID']['input'];
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalCreatePurchaseInvoiceTraceInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  detail: Scalars['JSON']['input'];
  eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
  id: Scalars['ID']['input'];
  purchaseInvoiceHeaderId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalCreateSupplierDocumentInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  classification?: InputMaybe<BusinessPartnerPortalSupplierDocumentClassificationEnum>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  errorCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalCompanyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalDocumentId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalProcessingStatus?: InputMaybe<Scalars['GraphQLString']['input']>;
  file?: InputMaybe<Scalars['JSON']['input']>;
  fileHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isArchived: Scalars['GraphQLBoolean']['input'];
  lastRetryAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
  rejectionNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  retryCount: Scalars['GraphQLInt']['input'];
  sentForProcessingAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status: BusinessPartnerPortalSupplierDocumentStatusEnum;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export enum BusinessPartnerPortalExtractionFieldOriginEnum {
  CUSTOM = 'CUSTOM',
  FIXED = 'FIXED',
}

export enum BusinessPartnerPortalExtractionFieldScopeEnum {
  HEADER = 'HEADER',
  LINE = 'LINE',
}

/**
 * Payload of the force-duplicate operation: the invoice that sits in the duplicate state and is
 * confirmed as not being a duplicate.
 */
export type BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput = {
  id: Scalars['ID']['input'];
};

export enum BusinessPartnerPortalLegalEntityContactNotificationTypesEnum {
  BLOCKED_WITHOUT_SUPPLIER = 'BLOCKED_WITHOUT_SUPPLIER',
  DUPLICATE_INVOICE = 'DUPLICATE_INVOICE',
  HOLD_RELEASED = 'HOLD_RELEASED',
  INCOMPLETE_LEGAL_ENTITY_CONFIGURATION = 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
  INVOICE_IN_REVIEW = 'INVOICE_IN_REVIEW',
  SAP_SEND_ERROR = 'SAP_SEND_ERROR',
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
}

export type BusinessPartnerPortalLegalEntityCustomFieldValueInput = {
  definitionId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

export enum BusinessPartnerPortalPartnerAddressTypeEnum {
  BILLING = 'BILLING',
  HEADQUARTERS = 'HEADQUARTERS',
  OFFICE = 'OFFICE',
  OTHER = 'OTHER',
  SHIPPING = 'SHIPPING',
  WAREHOUSE = 'WAREHOUSE',
}

export enum BusinessPartnerPortalPaymentMethodDirectionEnum {
  INCOMING = 'INCOMING',
  OUTGOING = 'OUTGOING',
}

export enum BusinessPartnerPortalPaymentMethodTypeEnum {
  CARD = 'CARD',
  CASH = 'CASH',
  CHECK = 'CHECK',
  DIGITAL_WALLET = 'DIGITAL_WALLET',
  DIRECT_DEBIT = 'DIRECT_DEBIT',
  ELECTRONIC = 'ELECTRONIC',
  OTHER = 'OTHER',
  WIRE = 'WIRE',
}

/**
 * Payload of the preview operation: what the derivation needs and nothing else. It reads and writes
 * nothing. legalEntityId is the legal entity selected in the edit (the stored one when absent): the
 * catalog, the tolerances and the customer verdict come from it.
 */
export type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  fiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  hasManualTaxAmounts: Scalars['GraphQLBoolean']['input'];
  id: Scalars['ID']['input'];
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  positions: Array<BusinessPartnerPortalPreviewPurchaseInvoiceHeaderPositionInput>;
  taxBreakdownAmounts: Array<BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountInput>;
};

/**
 * A line of the preview payload: the same as a saved line without the description and the custom
 * field values, which do not take part in any derived amount.
 */
export type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderPositionInput = {
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  quantity: Scalars['GraphQLFloat']['input'];
  taxes: Array<BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxInput>;
  unitPrice: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput = {
  definitionId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

export enum BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum {
  ARCHIVE_FAILED = 'ARCHIVE_FAILED',
  CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY = 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
  DOUBTFUL_DOCUMENT = 'DOUBTFUL_DOCUMENT',
  DUPLICATED = 'DUPLICATED',
  EXTENDING_FAILED = 'EXTENDING_FAILED',
  EXTRACTION_FAILED = 'EXTRACTION_FAILED',
  HELD = 'HELD',
  REQUIRED_FIELDS_MISSING = 'REQUIRED_FIELDS_MISSING',
  RULE_REVIEW = 'RULE_REVIEW',
  SEND_ERP_ERROR = 'SEND_ERP_ERROR',
  SEVERAL_SUPPLIERS = 'SEVERAL_SUPPLIERS',
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
  TAX_ERROR = 'TAX_ERROR',
  TIMEOUT = 'TIMEOUT',
  WITHOUT_SUPPLIER = 'WITHOUT_SUPPLIER',
}

/** WITHOUT_LEGAL_ENTITY while neither the invoice nor the edit has a legal entity; otherwise MATCH or MISMATCH of the customer tax id read against the one of the legal entity, and NO_VERDICT when one of the two is missing. */
export enum BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictEnum {
  MATCH = 'MATCH',
  MISMATCH = 'MISMATCH',
  NO_VERDICT = 'NO_VERDICT',
  WITHOUT_LEGAL_ENTITY = 'WITHOUT_LEGAL_ENTITY',
}

/**
 * Whether the tax id read from the document matches the tax id of the selected supplier master.
 * NO_VERDICT when there is nothing to compare: no read value, or no supplier selected.
 */
export enum BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictEnum {
  MATCH = 'MATCH',
  MISMATCH = 'MISMATCH',
  NO_VERDICT = 'NO_VERDICT',
}

export type BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueInput = {
  definitionId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

/**
 * The findings the review derivation can emit. The first six keep the name of the trace event type
 * that records the same finding when the pipeline writes it; UNASSIGNED_READ_TAX_BREAKDOWN and
 * LEGAL_ENTITY_TIN_MISMATCH, DOUBT_REASON and DOUBT_ACTION are findings that exist only in the preview:
 * some read breakdown rows are explained by no derived row, the customer tax id read differs from the
 * one of the legal entity, each reason the invoice is doubtful carries a DOUBT_REASON (its detail has
 * the reason code and its figures) and each action of the step 2 doubt review a DOUBT_ACTION (its
 * detail has the field, the kind and the values; only an action that changes a value raises one).
 */
export enum BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum {
  CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY = 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
  DOUBT_ACTION = 'DOUBT_ACTION',
  DOUBT_REASON = 'DOUBT_REASON',
  LEGAL_ENTITY_TIN_MISMATCH = 'LEGAL_ENTITY_TIN_MISMATCH',
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
  TAX_AMBIGUOUS = 'TAX_AMBIGUOUS',
  TAX_AMOUNT_MISMATCH = 'TAX_AMOUNT_MISMATCH',
  TAX_UNMATCHED = 'TAX_UNMATCHED',
  TOTAL_AMOUNT_MISMATCH = 'TOTAL_AMOUNT_MISMATCH',
  UNASSIGNED_READ_TAX_BREAKDOWN = 'UNASSIGNED_READ_TAX_BREAKDOWN',
}

export enum BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum {
  ARCHIVED = 'ARCHIVED',
  ARCHIVE_FAILED = 'ARCHIVE_FAILED',
  CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY = 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
  EXTRACTION_HANDLER_ERROR = 'EXTRACTION_HANDLER_ERROR',
  EXTRACTION_STEP_TWO_FIELDS_READ = 'EXTRACTION_STEP_TWO_FIELDS_READ',
  EXTRACTION_STEP_TWO_REQUESTED = 'EXTRACTION_STEP_TWO_REQUESTED',
  LEGAL_ENTITY_DATA_COPIED = 'LEGAL_ENTITY_DATA_COPIED',
  LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED = 'LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED',
  PDF_FORWARD_FAILED = 'PDF_FORWARD_FAILED',
  REQUIRED_EXTRACTION_FIELDS_MISSING = 'REQUIRED_EXTRACTION_FIELDS_MISSING',
  SEND_FAILED = 'SEND_FAILED',
  SENT_TO_ERP = 'SENT_TO_ERP',
  SUPPLIER_DATA_COPIED = 'SUPPLIER_DATA_COPIED',
  SUPPLIER_NAME_TIEBREAK = 'SUPPLIER_NAME_TIEBREAK',
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
  TAX_AMBIGUOUS = 'TAX_AMBIGUOUS',
  TAX_AMOUNT_MISMATCH = 'TAX_AMOUNT_MISMATCH',
  TAX_RATE_DEDUCED = 'TAX_RATE_DEDUCED',
  TAX_UNMATCHED = 'TAX_UNMATCHED',
  TOTAL_AMOUNT_MISMATCH = 'TOTAL_AMOUNT_MISMATCH',
}

/** Payload of the release-hold operation: the held invoice to release before its hold days pass. */
export type BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput = {
  id: Scalars['ID']['input'];
};

/**
 * Payload of the reprocess operation: the invoice in review or in error to send through the flow
 * again. The backend picks the transition (repeat step 2 or reprocess whole) from the issues.
 */
export type BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput = {
  id: Scalars['ID']['input'];
};

/**
 * One tax of a line in the review payload. id is generated by the client and identifies the stored row
 * when it exists; taxId is the catalog tax the reviewer chose. A row without taxId keeps the stored
 * percentage and label (an unmatched read). The amount is never sent: the server derives it.
 */
export type BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxInput = {
  id: Scalars['ID']['input'];
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

/**
 * The amount typed for one row of the tax breakdown, used only in manual mode. key identifies the row:
 * the catalog taxId, or UNMATCHED:<percentage> for a row without a catalog tax.
 */
export type BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountInput = {
  amount: Scalars['GraphQLFloat']['input'];
  key: Scalars['GraphQLString']['input'];
};

/**
 * Payload of the save operation: the whole review of one invoice, replacing what is stored for the
 * editable fields, positions, position taxes and breakdown rows. The client generates the ids of new
 * lines and taxes; an id missing from the payload is deleted. No amount, percentage, copied supplier
 * or legal-entity field, extractedData or total is accepted: subtotal, taxAmount and totalAmount are
 * derived by the server and stored; the total read from the document stays only in the extraction
 * snapshot. isSupplierSelected is true when the reviewer selected a supplier in the selector during
 * this edit, even the same one: the save then repeats the master-data copy.
 * isLegalEntitySelected says the same of the legal-entity selector, which also assigns a legal entity
 * to an invoice that has none; a null or absent legalEntityId keeps the stored one.
 */
export type BusinessPartnerPortalSavePurchaseInvoiceHeaderInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  customFieldValues?: InputMaybe<
    Array<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput>
  >;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  fiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  hasManualTaxAmounts: Scalars['GraphQLBoolean']['input'];
  id: Scalars['ID']['input'];
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  isLegalEntitySelected: Scalars['GraphQLBoolean']['input'];
  isSupplierSelected: Scalars['GraphQLBoolean']['input'];
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  originalSupplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentMethodId?: InputMaybe<Scalars['ID']['input']>;
  positions: Array<BusinessPartnerPortalSavePurchaseInvoiceHeaderPositionInput>;
  registrationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  taxBreakdownAmounts: Array<BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountInput>;
};

/**
 * A line of the review payload. id is generated by the client (a UUID), so one payload creates or
 * updates; array order is the stored order (positionNumber). The line amount is never sent: the
 * server computes it from quantity, unitPrice and the discount. Send exactly one of discountPercent
 * and discountAmount (the one written last; no discount is discountPercent 0); the server derives the
 * other, and a line that sends both or neither is rejected with a 400. Product code is not accepted.
 */
export type BusinessPartnerPortalSavePurchaseInvoiceHeaderPositionInput = {
  customFieldValues?: InputMaybe<
    Array<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput>
  >;
  description: Scalars['GraphQLString']['input'];
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  quantity: Scalars['GraphQLFloat']['input'];
  taxes: Array<BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxInput>;
  unitPrice: Scalars['GraphQLFloat']['input'];
};

export enum BusinessPartnerPortalSupplierDocumentClassificationEnum {
  DOUBTFUL = 'DOUBTFUL',
  INVOICE = 'INVOICE',
  NOT_INVOICE = 'NOT_INVOICE',
}

export enum BusinessPartnerPortalSupplierDocumentDocumentTypeEnum {
  CREDIT_NOTE = 'CREDIT_NOTE',
  DEBIT_NOTE = 'DEBIT_NOTE',
  INVOICE = 'INVOICE',
  OTHER = 'OTHER',
  PROFORMA = 'PROFORMA',
}

export enum BusinessPartnerPortalSupplierDocumentReceptionChannelEnum {
  EMAIL = 'EMAIL',
  MANUAL = 'MANUAL',
  PORTAL = 'PORTAL',
}

export enum BusinessPartnerPortalSupplierDocumentStatusEnum {
  DISCARDED = 'DISCARDED',
  ERROR = 'ERROR',
  LINKED = 'LINKED',
  PENDING_UPLOAD = 'PENDING_UPLOAD',
  PROCESSED = 'PROCESSED',
  PROCESSING = 'PROCESSING',
  REJECTED = 'REJECTED',
  SENT_FOR_PROCESSING = 'SENT_FOR_PROCESSING',
  UPLOADED = 'UPLOADED',
  VALIDATED = 'VALIDATED',
}

/**
 * Payload of the manual transition operation: the invoice and the state it must move to. The origin
 * state is never sent, the handler reads the one stored on the invoice.
 */
export type BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput = {
  id: Scalars['ID']['input'];
  toStateId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalUpdateBusinessPartnerByIdInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  legalEntityIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchasesFiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  tenant?: InputMaybe<BusinessPartnerPortalBusinessPartnerTenantGroupInput>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  website?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput = {
  businessPartnerId: Scalars['ID']['input'];
  legalEntityId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalUpdateBusinessPartnersInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  legalEntityIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchasesFiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  website?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdateExtractionFieldByIdInput = {
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
};

export type BusinessPartnerPortalUpdateExtractionFieldsInput = {
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type BusinessPartnerPortalUpdateExtractionTemplateFieldsInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type BusinessPartnerPortalUpdateLegalEntitiesInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  archiveFileStorageId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  legalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  registrationNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  rowAmountTolerance?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sendWithAmbiguousTaxes?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sendWithUnmatchedTaxes?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  totalAmountTolerance?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdateLegalEntityByIdInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  archiveFileStorageId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  customFieldValues?: InputMaybe<Array<BusinessPartnerPortalLegalEntityCustomFieldValueInput>>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  legalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  registrationNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  rowAmountTolerance?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sendWithAmbiguousTaxes?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sendWithUnmatchedTaxes?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  totalAmountTolerance?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdateLegalEntityContactByIdInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  langId?: InputMaybe<Scalars['ID']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  notificationTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type BusinessPartnerPortalUpdateLegalEntityContactsInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  langId?: InputMaybe<Scalars['ID']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  notificationTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerAddressByIdInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrimary?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  type?: InputMaybe<BusinessPartnerPortalPartnerAddressTypeEnum>;
};

export type BusinessPartnerPortalUpdatePartnerAddressesInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrimary?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  type?: InputMaybe<BusinessPartnerPortalPartnerAddressTypeEnum>;
};

export type BusinessPartnerPortalUpdatePartnerContactByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  department?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  firstName?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrincipal?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUser?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  position?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerContactsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  department?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  firstName?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrincipal?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUser?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  position?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerExtractionFieldsInput = {
  admittedValues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  context?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput = {
  accountHolderName?: InputMaybe<Scalars['GraphQLString']['input']>;
  accountNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  bankName?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  expirationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  iban?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrimary?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  lastUsedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentMethodId?: InputMaybe<Scalars['ID']['input']>;
  routingNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  swiftCode?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerPaymentMethodsInput = {
  accountHolderName?: InputMaybe<Scalars['GraphQLString']['input']>;
  accountNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  bankName?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  expirationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  iban?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrimary?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  lastUsedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentMethodId?: InputMaybe<Scalars['ID']['input']>;
  routingNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  swiftCode?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdatePaymentMethodByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  direction?: InputMaybe<BusinessPartnerPortalPaymentMethodDirectionEnum>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isAccountNumberRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRecurringSupported?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRoutingInfoRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<BusinessPartnerPortalPaymentMethodTypeEnum>;
};

export type BusinessPartnerPortalUpdatePaymentMethodsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  direction?: InputMaybe<BusinessPartnerPortalPaymentMethodDirectionEnum>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isAccountNumberRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRecurringSupported?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRoutingInfoRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<BusinessPartnerPortalPaymentMethodTypeEnum>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput = {
  approvalNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  customFieldValues?: InputMaybe<
    Array<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput>
  >;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  hasManualTaxAmounts?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  legalEntityLegalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  legalEntityTin?: InputMaybe<Scalars['GraphQLString']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  originalSupplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  paymentMethodId?: InputMaybe<Scalars['ID']['input']>;
  paymentMethodLabel?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  receivedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  registrationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierAddressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierAddressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierCity?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierCountryCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierDocument?: InputMaybe<BusinessPartnerPortalUpdateSupplierDocumentByIdInput>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierLegalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierPostalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierProvince?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierTin?: InputMaybe<Scalars['GraphQLString']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  totalAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput = {
  approvalNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalPositionId?: InputMaybe<Scalars['ID']['input']>;
  hasManualTaxAmounts?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  legalEntityLegalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  legalEntityTin?: InputMaybe<Scalars['GraphQLString']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  originalSupplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  paymentMethodId?: InputMaybe<Scalars['ID']['input']>;
  paymentMethodLabel?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  receivedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  registrationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierAddressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierAddressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierCity?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierCountryCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierDocument?: InputMaybe<BusinessPartnerPortalUpdateSupplierDocumentsInput>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierLegalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierPostalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierProvince?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierTin?: InputMaybe<Scalars['GraphQLString']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  totalAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput = {
  customFieldValues?: InputMaybe<
    Array<BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueInput>
  >;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  expenseCategory?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  positionTotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  unitPrice?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput = {
  amount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  purchaseInvoicePositionId?: InputMaybe<Scalars['ID']['input']>;
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxesInput = {
  amount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  purchaseInvoicePositionId?: InputMaybe<Scalars['ID']['input']>;
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoicePositionsInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  expenseCategory?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  positionTotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  unitPrice?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput = {
  amount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  base?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownsInput = {
  amount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  base?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceTraceByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  detail?: InputMaybe<Scalars['JSON']['input']>;
  eventType?: InputMaybe<BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum>;
  id: Scalars['ID']['input'];
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceTracesInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  detail?: InputMaybe<Scalars['JSON']['input']>;
  eventType?: InputMaybe<BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdateSupplierDocumentByIdInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  classification?: InputMaybe<BusinessPartnerPortalSupplierDocumentClassificationEnum>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  errorCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalCompanyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalDocumentId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalProcessingStatus?: InputMaybe<Scalars['GraphQLString']['input']>;
  fileHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isArchived?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastRetryAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  receptionChannel?: InputMaybe<BusinessPartnerPortalSupplierDocumentReceptionChannelEnum>;
  rejectionNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  retryCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sentForProcessingAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<BusinessPartnerPortalSupplierDocumentStatusEnum>;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdateSupplierDocumentsInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  classification?: InputMaybe<BusinessPartnerPortalSupplierDocumentClassificationEnum>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  errorCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalCompanyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalDocumentId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalProcessingStatus?: InputMaybe<Scalars['GraphQLString']['input']>;
  fileHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isArchived?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastRetryAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  receptionChannel?: InputMaybe<BusinessPartnerPortalSupplierDocumentReceptionChannelEnum>;
  rejectionNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  retryCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sentForProcessingAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<BusinessPartnerPortalSupplierDocumentStatusEnum>;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUploadFilesSupplierDocumentInput = {
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  files: Array<StorageAccountFileManagerFileUploadedInput>;
  id: Scalars['ID']['input'];
  legalEntityId: Scalars['ID']['input'];
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput = {
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  files: Array<StorageAccountFileManagerFileUploadedInput>;
  id: Scalars['ID']['input'];
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export enum CommonAdministrativeAreaLevel1MapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN',
}

export enum CommonAdministrativeAreaLevel2MapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN',
}

export enum CommonAdministrativeAreaLevel3MapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN',
}

export enum CommonCountryMapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN',
}

export type CommonCreateAdministrativeAreaLevel1Input = {
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel1MapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  slug: Scalars['GraphQLString']['input'];
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateAdministrativeAreaLevel2Input = {
  administrativeAreaLevel1Id: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel2MapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  slug: Scalars['GraphQLString']['input'];
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateAdministrativeAreaLevel3Input = {
  administrativeAreaLevel1Id: Scalars['ID']['input'];
  administrativeAreaLevel2Id: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel3MapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  slug: Scalars['GraphQLString']['input'];
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateCountryInput = {
  administrativeAreaLevel1?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel3?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreas?: InputMaybe<Scalars['JSON']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha2: Scalars['GraphQLString']['input'];
  iso3166Alpha3: Scalars['GraphQLString']['input'];
  iso3166Numeric: Scalars['GraphQLString']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonCountryMapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  prefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateLangInput = {
  dir: CommonLangDirEnum;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  ietf: Scalars['GraphQLString']['input'];
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  isActive: Scalars['GraphQLBoolean']['input'];
  iso6392: Scalars['GraphQLString']['input'];
  iso6393: Scalars['GraphQLString']['input'];
  name: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export enum CommonLangDirEnum {
  LTR = 'LTR',
  RTL = 'RTL',
}

export type CommonUpdateAdministrativeAreaLevel1ByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel1MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreaLevel2ByIdInput = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel2MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreaLevel3ByIdInput = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel3MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreasLevel1Input = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel1MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreasLevel2Input = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel2MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreasLevel3Input = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel3MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateCountriesInput = {
  administrativeAreaLevel1?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel3?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreas?: InputMaybe<Scalars['JSON']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha2?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha3?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Numeric?: InputMaybe<Scalars['GraphQLString']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonCountryMapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  prefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateCountryByIdInput = {
  administrativeAreaLevel1?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel3?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreas?: InputMaybe<Scalars['JSON']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha2?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha3?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Numeric?: InputMaybe<Scalars['GraphQLString']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonCountryMapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  prefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateLangByIdInput = {
  dir?: InputMaybe<CommonLangDirEnum>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  ietf?: InputMaybe<Scalars['GraphQLString']['input']>;
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  iso6392?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso6393?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateLangsInput = {
  dir?: InputMaybe<CommonLangDirEnum>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ietf?: InputMaybe<Scalars['GraphQLString']['input']>;
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  iso6392?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso6393?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export enum CoreLangDir {
  LTR = 'LTR',
  RTL = 'RTL',
}

export enum CoreSearchKeyLang {
  id = 'id',
  ietf = 'ietf',
  iso6392 = 'iso6392',
  iso6393 = 'iso6393',
}

export type DashboardCreateLayoutInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type DashboardCreateLayoutItemInput = {
  cols: Scalars['GraphQLInt']['input'];
  config?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  layoutId: Scalars['ID']['input'];
  rows: Scalars['GraphQLInt']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId: Scalars['GraphQLString']['input'];
  x: Scalars['GraphQLInt']['input'];
  y: Scalars['GraphQLInt']['input'];
};

/**
 * Custom input for the save-my-layout mutation. Carries the layout metadata and
 * the full replacement list of items from the gridster callback payload.
 * The accountId is always resolved from @CurrentAccount() on the server — the
 * client MUST omit it; the server sets it before the XOR guard runs.
 */
export type DashboardSaveMyLayoutInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  items: Array<DashboardSaveMyLayoutItemInput>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

/**
 * Input for a single layout item sent by the gridster callback.
 * widgetId is a soft reference (code-side only, no DB FK to a widgets table).
 */
export type DashboardSaveMyLayoutItemInput = {
  cols: Scalars['GraphQLInt']['input'];
  config?: InputMaybe<Scalars['JSON']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  rows: Scalars['GraphQLInt']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId: Scalars['GraphQLString']['input'];
  x: Scalars['GraphQLInt']['input'];
  y: Scalars['GraphQLInt']['input'];
};

export type DashboardUpdateLayoutByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type DashboardUpdateLayoutItemByIdInput = {
  cols?: InputMaybe<Scalars['GraphQLInt']['input']>;
  config?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  layoutId?: InputMaybe<Scalars['ID']['input']>;
  rows?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId?: InputMaybe<Scalars['GraphQLString']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type DashboardUpdateLayoutItemsInput = {
  cols?: InputMaybe<Scalars['GraphQLInt']['input']>;
  config?: InputMaybe<Scalars['JSON']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  layoutId?: InputMaybe<Scalars['ID']['input']>;
  rows?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId?: InputMaybe<Scalars['GraphQLString']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type DashboardUpdateLayoutsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type FiscalCreatePositionInput = {
  code: Scalars['GraphQLString']['input'];
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type FiscalCreateTaxGroupInput = {
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type FiscalCreateTaxInput = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  category: FiscalTaxCategoryEnum;
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  percentage: Scalars['GraphQLFloat']['input'];
  positionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scope: FiscalTaxScopeEnum;
  taxGroupId: Scalars['ID']['input'];
};

export type FiscalCreateTaxPositionInput = {
  positionId: Scalars['ID']['input'];
  taxId: Scalars['ID']['input'];
};

export enum FiscalTaxCategoryEnum {
  AGRICULTURE = 'AGRICULTURE',
  EQUIVALENCE_SURCHARGE = 'EQUIVALENCE_SURCHARGE',
  EU_CONSUMER_VAT = 'EU_CONSUMER_VAT',
  EXEMPT_VAT = 'EXEMPT_VAT',
  EXPORT = 'EXPORT',
  IMPORT_CUSTOMS = 'IMPORT_CUSTOMS',
  IMPORT_PENDING_CUSTOMS = 'IMPORT_PENDING_CUSTOMS',
  IMPORT_SERVICES = 'IMPORT_SERVICES',
  INTRA_COMMUNITY = 'INTRA_COMMUNITY',
  PASS_THROUGH = 'PASS_THROUGH',
  RENTAL_WITHHOLDING = 'RENTAL_WITHHOLDING',
  REVERSE_CHARGE = 'REVERSE_CHARGE',
  STANDARD_VAT = 'STANDARD_VAT',
  WITHHOLDING = 'WITHHOLDING',
}

export enum FiscalTaxScopeEnum {
  PURCHASES = 'PURCHASES',
  SALES = 'SALES',
}

export type FiscalUpdatePositionByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FiscalUpdatePositionsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FiscalUpdateTaxByIdInput = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  category?: InputMaybe<FiscalTaxCategoryEnum>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  positionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scope?: InputMaybe<FiscalTaxScopeEnum>;
  taxGroupId?: InputMaybe<Scalars['ID']['input']>;
};

export type FiscalUpdateTaxGroupByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FiscalUpdateTaxGroupsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FiscalUpdateTaxPositionByIdInput = {
  positionId: Scalars['ID']['input'];
  taxId: Scalars['ID']['input'];
};

export type FiscalUpdateTaxesInput = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  category?: InputMaybe<FiscalTaxCategoryEnum>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  percentage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  positionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scope?: InputMaybe<FiscalTaxScopeEnum>;
  taxGroupId?: InputMaybe<Scalars['ID']['input']>;
};

export type FiscalUpdateTaxesPositionsInput = {
  positionId?: InputMaybe<Scalars['ID']['input']>;
  taxId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureCreateCustomFieldChildInput = {
  code: Scalars['GraphQLString']['input'];
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldChildCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  parentId: Scalars['ID']['input'];
};

export type FixtureCreateCustomFieldParentInput = {
  code: Scalars['GraphQLString']['input'];
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldParentCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type FixtureCreateLargeCatalogItemInput = {
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type FixtureCreateRelationHostDialogAsyncMultipleItemInput = {
  asyncMultipleItemId: Scalars['ID']['input'];
  relationHostDialogId: Scalars['ID']['input'];
};

export type FixtureCreateRelationHostDialogInput = {
  asyncItemId?: InputMaybe<Scalars['ID']['input']>;
  asyncMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code: Scalars['GraphQLString']['input'];
  gridItemId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  multipleSearchItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  multipleSelectItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  searchItemId?: InputMaybe<Scalars['ID']['input']>;
  selectItemId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureCreateRelationHostDialogMultipleSearchItemInput = {
  multipleSearchItemId: Scalars['ID']['input'];
  relationHostDialogId: Scalars['ID']['input'];
};

export type FixtureCreateRelationHostDialogMultipleSelectItemInput = {
  multipleSelectItemId: Scalars['ID']['input'];
  relationHostDialogId: Scalars['ID']['input'];
};

export type FixtureCreateRelationHostViewAsyncMultipleItemInput = {
  asyncMultipleItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureCreateRelationHostViewGridMultipleItemInput = {
  gridMultipleItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureCreateRelationHostViewInput = {
  asyncItemId?: InputMaybe<Scalars['ID']['input']>;
  asyncMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code: Scalars['GraphQLString']['input'];
  gridItemId?: InputMaybe<Scalars['ID']['input']>;
  gridMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id: Scalars['ID']['input'];
  multipleSearchItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  multipleSelectItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  searchItemId?: InputMaybe<Scalars['ID']['input']>;
  selectItemId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureCreateRelationHostViewMultipleSearchItemInput = {
  multipleSearchItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureCreateRelationHostViewMultipleSelectItemInput = {
  multipleSelectItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureCreateSmallCatalogItemInput = {
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type FixtureCreateStatefulItemInput = {
  channel?: InputMaybe<Scalars['GraphQLString']['input']>;
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
};

export type FixtureCustomFieldChildCustomFieldValueInput = {
  definitionId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

export type FixtureCustomFieldParentCustomFieldValueInput = {
  definitionId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

/**
 * Payload of the resolve operation: the item, a positive whole quantity and one photo (JPEG, PNG or
 * WebP, at most 10 MB, checked from its bytes). The state is never sent: the server moves the item to
 * READY from the state stored on the item.
 */
export type FixtureResolveStatefulItemInput = {
  id: Scalars['ID']['input'];
  photo: Scalars['Upload']['input'];
  quantity: Scalars['GraphQLInt']['input'];
};

/**
 * Payload of the manual transition operation: the item and the state it must move to. The origin
 * state is never sent, the handler reads the one stored on the item.
 */
export type FixtureTransitionStatefulItemInput = {
  id: Scalars['ID']['input'];
  toStateId: Scalars['ID']['input'];
};

export type FixtureUpdateCustomFieldChildByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldChildCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateCustomFieldChildrenInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateCustomFieldParentByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldParentCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FixtureUpdateCustomFieldParentsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FixtureUpdateLargeCatalogItemByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FixtureUpdateLargeCatalogItemsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FixtureUpdateRelationHostDialogAsyncMultipleItemByIdInput = {
  asyncMultipleItemId: Scalars['ID']['input'];
  relationHostDialogId: Scalars['ID']['input'];
};

export type FixtureUpdateRelationHostDialogAsyncMultipleItemsInput = {
  asyncMultipleItemId?: InputMaybe<Scalars['ID']['input']>;
  relationHostDialogId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostDialogByIdInput = {
  asyncItemId?: InputMaybe<Scalars['ID']['input']>;
  asyncMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  gridItemId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  multipleSearchItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  multipleSelectItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  searchItemId?: InputMaybe<Scalars['ID']['input']>;
  selectItemId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostDialogMultipleSearchItemByIdInput = {
  multipleSearchItemId: Scalars['ID']['input'];
  relationHostDialogId: Scalars['ID']['input'];
};

export type FixtureUpdateRelationHostDialogMultipleSearchItemsInput = {
  multipleSearchItemId?: InputMaybe<Scalars['ID']['input']>;
  relationHostDialogId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostDialogMultipleSelectItemByIdInput = {
  multipleSelectItemId: Scalars['ID']['input'];
  relationHostDialogId: Scalars['ID']['input'];
};

export type FixtureUpdateRelationHostDialogMultipleSelectItemsInput = {
  multipleSelectItemId?: InputMaybe<Scalars['ID']['input']>;
  relationHostDialogId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostDialogsInput = {
  asyncItemId?: InputMaybe<Scalars['ID']['input']>;
  asyncMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  gridItemId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  multipleSearchItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  multipleSelectItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  searchItemId?: InputMaybe<Scalars['ID']['input']>;
  selectItemId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostViewAsyncMultipleItemByIdInput = {
  asyncMultipleItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureUpdateRelationHostViewAsyncMultipleItemsInput = {
  asyncMultipleItemId?: InputMaybe<Scalars['ID']['input']>;
  relationHostViewId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostViewByIdInput = {
  asyncItemId?: InputMaybe<Scalars['ID']['input']>;
  asyncMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  gridItemId?: InputMaybe<Scalars['ID']['input']>;
  gridMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id: Scalars['ID']['input'];
  multipleSearchItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  multipleSelectItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  searchItemId?: InputMaybe<Scalars['ID']['input']>;
  selectItemId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostViewGridMultipleItemByIdInput = {
  gridMultipleItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureUpdateRelationHostViewGridMultipleItemsInput = {
  gridMultipleItemId?: InputMaybe<Scalars['ID']['input']>;
  relationHostViewId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostViewMultipleSearchItemByIdInput = {
  multipleSearchItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureUpdateRelationHostViewMultipleSearchItemsInput = {
  multipleSearchItemId?: InputMaybe<Scalars['ID']['input']>;
  relationHostViewId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostViewMultipleSelectItemByIdInput = {
  multipleSelectItemId: Scalars['ID']['input'];
  relationHostViewId: Scalars['ID']['input'];
};

export type FixtureUpdateRelationHostViewMultipleSelectItemsInput = {
  multipleSelectItemId?: InputMaybe<Scalars['ID']['input']>;
  relationHostViewId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateRelationHostViewsInput = {
  asyncItemId?: InputMaybe<Scalars['ID']['input']>;
  asyncMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  gridItemId?: InputMaybe<Scalars['ID']['input']>;
  gridMultipleItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id?: InputMaybe<Scalars['ID']['input']>;
  multipleSearchItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  multipleSelectItemIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  searchItemId?: InputMaybe<Scalars['ID']['input']>;
  selectItemId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateSmallCatalogItemByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FixtureUpdateSmallCatalogItemsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FixtureUpdateStatefulItemByIdInput = {
  channel?: InputMaybe<Scalars['GraphQLString']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
};

export type FixtureUpdateStatefulItemsInput = {
  channel?: InputMaybe<Scalars['GraphQLString']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
};

export type HubCreateAppAccountInput = {
  accountId: Scalars['ID']['input'];
  appId: Scalars['ID']['input'];
  isFavorite: Scalars['GraphQLBoolean']['input'];
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type HubCreateAppInput = {
  applicationId: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  /**
   * Redirect URI for the OAuth Authorization Code flow. Must be an absolute http(s) URL without fragment.
   * Validated server-side before provisioning. Used as OAuthClient.redirect (read by BR-OAUTH-AUTHCODE-005).
   */
  redirectUri: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  url: Scalars['GraphQLString']['input'];
};

/**
 * Input for saveMyLaunchpadLayout: the complete layout to persist for the current account.
 * Full-replaces all (appId, accountId) rows for this principal.
 * accountId is always resolved from @CurrentAccount() — any wire accountId is ignored.
 */
export type HubSaveMyLaunchpadLayoutInput = {
  /**
   * Ordered list of per-app position entries. Max MAX_LAUNCHPAD_ENTRIES items.
   * Each appId must be a valid UUID; duplicates are rejected before any DB write.
   */
  items: Array<HubSaveMyLaunchpadLayoutItemInput>;
};

/**
 * A single item in the saveMyLaunchpadLayout payload.
 * Carries the app identifier, group membership, and 2D position.
 * accountId is always resolved from the JWT principal — never from the wire.
 */
export type HubSaveMyLaunchpadLayoutItemInput = {
  /** UUID of the app to place. Must be a valid RFC 4122 UUID; duplicates within a call are rejected. */
  appId: Scalars['ID']['input'];
  /**
   * Whether this app belongs to the favorites dock (true) or the all-apps grid (false).
   * Favorites: y = 0, x = dock order. Non-favorites: free (x, y).
   */
  isFavorite: Scalars['GraphQLBoolean']['input'];
  /**
   * Horizontal cell position (SMALLINT -32768..32767). Null = unplaced; the frontend falls back to flow placement.
   * Favorites: dock left-to-right order. Non-favorites: free column in the 2D grid.
   */
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  /**
   * Vertical cell position (SMALLINT -32768..32767). Null = unplaced; the frontend falls back to flow placement.
   * Favorites: always 0 (single-row dock). Non-favorites: free row in the 2D grid.
   */
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

/** Input for toggle-favorite: only the app identifier — accountId is always derived from the JWT principal. */
export type HubToggleFavoriteAppInput = {
  appId: Scalars['ID']['input'];
};

export type HubUpdateAppAccountByIdInput = {
  accountId: Scalars['ID']['input'];
  appId: Scalars['ID']['input'];
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type HubUpdateAppByIdInput = {
  applicationId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  url?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type HubUpdateAppsAccountsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  appId?: InputMaybe<Scalars['ID']['input']>;
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type HubUpdateAppsInput = {
  applicationId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  url?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export enum IamAccountTypeEnum {
  SERVICE = 'SERVICE',
  USER = 'USER',
}

export type IamCreateAccountInput = {
  clientId: Scalars['ID']['input'];
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasAddChildTenants: Scalars['GraphQLBoolean']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scopes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tags?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  type: IamAccountTypeEnum;
  user?: InputMaybe<IamCreateUserInput>;
  username: Scalars['GraphQLString']['input'];
};

export type IamCreateBoundedContextInput = {
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  root: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type IamCreatePermissionInput = {
  boundedContextId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamCreatePermissionRoleInput = {
  permissionId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamCreateRoleAccountInput = {
  accountId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamCreateRoleInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  defaultRedirection?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasHiddenVerticalNavigation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  isMaster: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  permissionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamCreateTagInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type IamCreateTenantAccountInput = {
  accountId: Scalars['ID']['input'];
  tenantId: Scalars['ID']['input'];
};

export type IamCreateTenantInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  logo?: InputMaybe<Scalars['JSON']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name: Scalars['GraphQLString']['input'];
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamCreateUserInput = {
  accountId: Scalars['ID']['input'];
  avatar?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  langId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  name: Scalars['GraphQLString']['input'];
  password: Scalars['GraphQLString']['input'];
  rememberToken?: InputMaybe<Scalars['GraphQLString']['input']>;
  surname?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamMeMetaItemsInput = {
  items: Scalars['JSON']['input'];
  key: Scalars['GraphQLString']['input'];
};

export type IamUpdateAccountByIdInput = {
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasAddChildTenants?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scopes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tags?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  type?: InputMaybe<IamAccountTypeEnum>;
  user?: InputMaybe<IamUpdateUserByIdInput>;
  username?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateAccountsInput = {
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scopes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tags?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  type?: InputMaybe<IamAccountTypeEnum>;
  user?: InputMaybe<IamUpdateUsersInput>;
  username?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateBoundedContextByIdInput = {
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  root?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type IamUpdateBoundedContextsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  root?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type IamUpdateMeAccountInput = {
  currentPassword?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  user?: InputMaybe<IamUpdateMeUserInput>;
  username?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateMeUserInput = {
  avatar?: InputMaybe<Scalars['GraphQLString']['input']>;
  langId?: InputMaybe<Scalars['ID']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  surname?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdatePermissionByIdInput = {
  boundedContextId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdatePermissionRoleByIdInput = {
  permissionId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamUpdatePermissionsInput = {
  boundedContextId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdatePermissionsRolesInput = {
  permissionId?: InputMaybe<Scalars['ID']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateRoleAccountByIdInput = {
  accountId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamUpdateRoleByIdInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  defaultRedirection?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasHiddenVerticalNavigation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  permissionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdateRolesAccountsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateRolesInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  defaultRedirection?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasHiddenVerticalNavigation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  permissionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdateTagByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateTagsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateTenantAccountByIdInput = {
  accountId: Scalars['ID']['input'];
  tenantId: Scalars['ID']['input'];
};

export type IamUpdateTenantByIdInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  logo?: InputMaybe<Scalars['JSON']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateTenantsAccountsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateTenantsInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  logo?: InputMaybe<Scalars['JSON']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateUserByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  avatar?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  langId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  rememberToken?: InputMaybe<Scalars['GraphQLString']['input']>;
  surname?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateUsersInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  avatar?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  langId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  rememberToken?: InputMaybe<Scalars['GraphQLString']['input']>;
  surname?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type NorthwindCreateShipmentInput = {
  attemptNumber: Scalars['GraphQLInt']['input'];
  executedAt: Scalars['GraphQLISODateTime']['input'];
  id: Scalars['ID']['input'];
  payload?: InputMaybe<Scalars['JSON']['input']>;
  response?: InputMaybe<Scalars['GraphQLString']['input']>;
  status: NorthwindShipmentStatusEnum;
};

export enum NorthwindShipmentStatusEnum {
  FAIL = 'FAIL',
  SUCCESS = 'SUCCESS',
}

export type NorthwindUpdateShipmentByIdInput = {
  attemptNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  payload?: InputMaybe<Scalars['JSON']['input']>;
  response?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<NorthwindShipmentStatusEnum>;
};

export type NorthwindUpdateShipmentsInput = {
  attemptNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  response?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<NorthwindShipmentStatusEnum>;
};

export enum OAuthApplicationTokenEndpointAuthMethodEnum {
  CLIENT_SECRET_BASIC = 'CLIENT_SECRET_BASIC',
  NONE = 'NONE',
}

export enum OAuthClientGrantTypeEnum {
  AUTHORIZATION_CODE = 'AUTHORIZATION_CODE',
  CLIENT_CREDENTIALS = 'CLIENT_CREDENTIALS',
  REFRESH_TOKEN = 'REFRESH_TOKEN',
}

export type OAuthCreateAccessTokenInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  audience?: InputMaybe<Scalars['GraphQLString']['input']>;
  clientId: Scalars['ID']['input'];
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isRevoked: Scalars['GraphQLBoolean']['input'];
  refreshToken?: InputMaybe<OAuthCreateRefreshTokenInput>;
};

export type OAuthCreateApplicationClientInput = {
  applicationId: Scalars['ID']['input'];
  clientId: Scalars['ID']['input'];
};

export type OAuthCreateApplicationInput = {
  clientIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  secret?: InputMaybe<Scalars['GraphQLString']['input']>;
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum;
};

export type OAuthCreateAuthorizationCodeInput = {
  accountId: Scalars['ID']['input'];
  clientId: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  codeChallenge?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallengeMethod?: InputMaybe<Scalars['GraphQLString']['input']>;
  expiresAt: Scalars['GraphQLISODateTime']['input'];
  id: Scalars['ID']['input'];
  isUsed: Scalars['GraphQLBoolean']['input'];
  redirectUri: Scalars['GraphQLString']['input'];
  resource?: InputMaybe<Scalars['GraphQLString']['input']>;
  scopes?: InputMaybe<Scalars['JSON']['input']>;
};

export type OAuthCreateClientInput = {
  accessTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  applicationIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  authUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  grantType: OAuthClientGrantTypeEnum;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isMaster: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  redirect?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  scopeOptions?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type OAuthCreateCredentialInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  accountId: Scalars['ID']['input'];
  grantType: OAuthCredentialGrantTypeEnum;
  id: Scalars['ID']['input'];
  impersonatorAccountId?: InputMaybe<Scalars['ID']['input']>;
  ipAddress?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenId?: InputMaybe<Scalars['ID']['input']>;
  userAgent?: InputMaybe<Scalars['GraphQLString']['input']>;
};

/**
 * Input for the impersonate-token flow. The requester is NEVER a client-supplied field — it is
 * resolved from the JWT-authenticated caller behind `@Auth('oAuth.credential.impersonalize')`.
 */
export type OAuthCreateImpersonateTokenInput = {
  /** The account to impersonate. */
  targetAccountId: Scalars['String']['input'];
};

export type OAuthCreateRefreshTokenInput = {
  accessTokenId: Scalars['ID']['input'];
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  familyId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  isRevoked: Scalars['GraphQLBoolean']['input'];
  tokenHash: Scalars['GraphQLString']['input'];
};

export type OAuthCreateScopeInput = {
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type OAuthCreateSessionInput = {
  accountId: Scalars['ID']['input'];
  expiresAt: Scalars['GraphQLISODateTime']['input'];
  id: Scalars['ID']['input'];
  isRevoked: Scalars['GraphQLBoolean']['input'];
};

export enum OAuthCredentialGrantTypeEnum {
  AUTHORIZATION_CODE = 'AUTHORIZATION_CODE',
  CLIENT_CREDENTIALS = 'CLIENT_CREDENTIALS',
  IMPERSONATION = 'IMPERSONATION',
  PASSWORD = 'PASSWORD',
  REFRESH_TOKEN = 'REFRESH_TOKEN',
}

export type OAuthUpdateAccessTokenByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  audience?: InputMaybe<Scalars['GraphQLString']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  refreshToken?: InputMaybe<OAuthUpdateRefreshTokenByIdInput>;
};

export type OAuthUpdateAccessTokensInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  audience?: InputMaybe<Scalars['GraphQLString']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  refreshToken?: InputMaybe<OAuthUpdateRefreshTokensInput>;
};

export type OAuthUpdateApplicationByIdInput = {
  clientIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  secret?: InputMaybe<Scalars['GraphQLString']['input']>;
  tokenEndpointAuthMethod?: InputMaybe<OAuthApplicationTokenEndpointAuthMethodEnum>;
};

export type OAuthUpdateApplicationClientByIdInput = {
  applicationId: Scalars['ID']['input'];
  clientId: Scalars['ID']['input'];
};

export type OAuthUpdateApplicationsClientsInput = {
  applicationId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
};

export type OAuthUpdateApplicationsInput = {
  clientIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  secret?: InputMaybe<Scalars['GraphQLString']['input']>;
  tokenEndpointAuthMethod?: InputMaybe<OAuthApplicationTokenEndpointAuthMethodEnum>;
};

export type OAuthUpdateAuthorizationCodeByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallenge?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallengeMethod?: InputMaybe<Scalars['GraphQLString']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isUsed?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  redirectUri?: InputMaybe<Scalars['GraphQLString']['input']>;
  resource?: InputMaybe<Scalars['GraphQLString']['input']>;
  scopes?: InputMaybe<Scalars['JSON']['input']>;
};

export type OAuthUpdateAuthorizationCodesInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallenge?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallengeMethod?: InputMaybe<Scalars['GraphQLString']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isUsed?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  redirectUri?: InputMaybe<Scalars['GraphQLString']['input']>;
  resource?: InputMaybe<Scalars['GraphQLString']['input']>;
  scopes?: InputMaybe<Scalars['JSON']['input']>;
};

export type OAuthUpdateClientByIdInput = {
  accessTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  applicationIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  authUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  grantType?: InputMaybe<OAuthClientGrantTypeEnum>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  redirect?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  scopeOptions?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type OAuthUpdateClientsInput = {
  accessTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  applicationIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  authUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  grantType?: InputMaybe<OAuthClientGrantTypeEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  redirect?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  scopeOptions?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type OAuthUpdateCredentialByIdInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  accountId?: InputMaybe<Scalars['ID']['input']>;
  grantType?: InputMaybe<OAuthCredentialGrantTypeEnum>;
  id: Scalars['ID']['input'];
  impersonatorAccountId?: InputMaybe<Scalars['ID']['input']>;
  ipAddress?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenId?: InputMaybe<Scalars['ID']['input']>;
  userAgent?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateCredentialsInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  accountId?: InputMaybe<Scalars['ID']['input']>;
  grantType?: InputMaybe<OAuthCredentialGrantTypeEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  impersonatorAccountId?: InputMaybe<Scalars['ID']['input']>;
  ipAddress?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenId?: InputMaybe<Scalars['ID']['input']>;
  userAgent?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateRefreshTokenByIdInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  familyId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  tokenHash?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateRefreshTokensInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  familyId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  tokenHash?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateScopeByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type OAuthUpdateScopesInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type OAuthUpdateSessionByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type OAuthUpdateSessionsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

/**
 * -----------------------------------------------------------------------------
 * # QueryStatementInput → the Aurora Query DSL (How-To)
 * -----------------------------------------------------------------------------
 * The Aurora Query DSL is the ORM-neutral wire contract for querying aggregates.
 * It replaced the Sequelize-shaped `QueryStatement` (F3 cutover): it is
 * isomorphic to Drizzle's Relational Query Builder v2 and carries NO
 * ORM-specific keys — no `include`, `attributes`, `literal`, `fn`, or `col`.
 *
 * ```graphql
 * input QueryStatementInput {
 *   where: JSON
 *   relations: JSON
 *   order: JSON
 *   aggregation: JSON
 *   limit: GraphQLInt
 *   offset: GraphQLInt
 * }
 * ```
 *
 * ## GENERAL NOTES
 * - **Four blocks, each with ONE job**: `where` filters rows (parent rows,
 *   including via a relation-key EXISTS check); `relations` shapes which
 *   children get loaded and how, WITHOUT touching which parent rows come back;
 *   `order` sorts, including by a relation column via dot-path; `aggregation`
 *   routes count/sum/avg/min/max/group queries to the core select builder.
 *   This is a deliberate split from Sequelize's `include`, which conflated
 *   "load this association", "filter parents by it", and "shape the joined
 *   rows" into one option bag — the DSL never lets you accidentally do two of
 *   those at once.
 * - **No raw escape hatch**: there is no `literal`, `fn`, `col`, or raw-SQL key
 *   anywhere in the DSL. Every query is validated by a default-deny whitelist
 *   walker before translation — an operator or key that is not on the
 *   whitelist is rejected before it reaches the database. This closes the
 *   injection surface the old `attributes: { literal: ... }` escape hatch
 *   opened.
 * - **Operator names are Aurora-owned**, not Sequelize Symbol operators: no
 *   `[Op.gte]`/`"[gte]"` bracket-stringified keys — a leaf comparison is a
 *   plain object, e.g. `{ "age": { "gte": 18 } }`.
 *
 * # WHERE — Filtering
 * A nested filter tree. Each key is either a logical connector (`and`/`or`/
 * `not`) or a field/relation name mapped to a leaf comparison (or, for a
 * relation name, a nested `where` node evaluated as an EXISTS check against
 * that relation).
 *
 * ### Logical combinations
 * ```json
 * {
 *   "where": {
 *     "and": [
 *       { "status": { "eq": "active" } },
 *       { "age": { "gte": 18 } }
 *     ]
 *   }
 * }
 * ```
 *
 * Other forms:
 * ```json
 * { "where": { "or": [ { "role": { "eq": "admin" } }, { "role": { "eq": "editor" } } ] } }
 * { "where": { "not": { "deletedAt": { "isNull": false } } } }
 * ```
 *
 * Supported: `and`, `or`, `not`.
 *
 * ### Filtering parents by a relation (EXISTS, not a join)
 * A relation key placed inside `where` filters the PARENT rows by an EXISTS on
 * that relation — it does NOT shape or load the related rows. To also load
 * the relation's data, add it (independently) to the `relations` block below.
 *
 * ```json
 * { "where": { "role": { "name": { "iLike": "%admin%" } } } }
 * ```
 * Only parent rows that have at least one related `role` whose `name` matches
 * are returned. This is the DSL's answer to Sequelize's
 * `{ "include": [...], "where": { "$role.name$": "..." } }` path-syntax
 * join-filter — no `$...$` qualification needed, no ambiguity about which
 * table a bare column name belongs to (the relation key already scopes it).
 *
 * ### Equality & nulls
 * ```json
 * { "where": { "id": { "eq": 123 } } }
 * { "where": { "tenantId": { "ne": "public" } } }
 * { "where": { "deletedAt": { "isNull": true } } }
 * ```
 *
 * Supported: `eq`, `ne`, `isNull`.
 *
 * ### Comparisons (numbers/dates)
 * ```json
 * { "where": { "price": { "gt": 10 } } }
 * { "where": { "price": { "gte": 10 } } }
 * { "where": { "createdAt": { "lt": "2025-01-01T00:00:00Z" } } }
 * ```
 *
 * Supported: `gt`, `gte`, `lt`, `lte`.
 *
 * ### Ranges
 * ```json
 * { "where": { "score": { "between": [70, 90] } } }
 * ```
 *
 * Supported: `between` (two-element tuple `[min, max]`).
 *
 * ### Sets (IN / NOT IN)
 * ```json
 * { "where": { "status": { "in": ["draft", "published"] } } }
 * { "where": { "status": { "notIn": ["archived"] } } }
 * ```
 *
 * Supported: `in`, `notIn`.
 *
 * ### Pattern matching (strings)
 * ```json
 * { "where": { "name": { "iLike": "%madrid%" } } }
 * ```
 *
 * Supported: `iLike` (case-insensitive `LIKE`, dialect-specific to Postgres —
 * the DSL keeps the name close to the operator most APIs already use).
 *
 * ### Arrays
 * ```json
 * { "where": { "tags": { "overlap": ["react", "node"] } } }
 * { "where": { "tags": { "contains": ["graphql"] } } }
 * ```
 *
 * Supported: `contains`, `overlap`.
 *
 * # RELATIONS — Shaping Loaded Children
 * `relations` is a SEPARATE block from `where`. It declares, per relation,
 * either `true` (load with no extra shaping) or a recursive query node that
 * restricts/orders/paginates the LOADED CHILDREN without touching which parent
 * rows come back.
 *
 * Load with no shaping:
 * ```json
 * { "relations": { "role": true } }
 * ```
 *
 * Shape the loaded children (parents are untouched — a parent with no
 * matching child still appears, with an empty relation):
 * ```json
 * {
 *   "relations": {
 *     "role": {
 *       "where": { "active": { "eq": true } },
 *       "order": [{ "field": "name", "dir": "asc" }],
 *       "limit": 5
 *     }
 *   }
 * }
 * ```
 *
 * Nested relations (recursive):
 * ```json
 * {
 *   "relations": {
 *     "fleetAircraft": {
 *       "relations": {
 *         "aircraftModel": true
 *       }
 *     }
 *   }
 * }
 * ```
 *
 * Many-to-many relations use the same shape as any other relation — the DSL
 * does not expose a pivot-table option bag (`through`); pivot columns, if
 * needed, are modeled as their own aggregate/relation.
 *
 * ---
 *
 * # ORDER — Sorting
 * An array of `{ field, dir }` entries. `field` accepts a dot-path to a
 * relation column; `dir` is `"asc"` or `"desc"`.
 *
 * ```json
 * { "order": [{ "field": "createdAt", "dir": "desc" }] }
 * { "order": [{ "field": "name", "dir": "asc" }, { "field": "id", "dir": "desc" }] }
 * ```
 *
 * Order by a relation column (dot-path):
 * ```json
 * { "order": [{ "field": "role.name", "dir": "asc" }] }
 * ```
 * When the RQB v2 engine cannot express ordering the parent by a relation
 * column, the query transparently routes to the core select builder (a join)
 * — the caller receives the same DSL result shape either way.
 *
 * ### KNOWN LIMITATION — cannot order by an `aggregation` alias
 * `order.field` must name a REAL column (own table, or `relation.column` via
 * dot-path) — it is resolved with a plain column lookup against the base table
 * (or the joined relation table), never against the `SELECT` list. It CANNOT
 * name an `aggregation.fields[].as` alias:
 * ```json
 * {
 *   "aggregation": { "fields": [{ "fn": "count", "field": "id", "as": "total" }], "groupBy": ["status"] },
 *   "order": [{ "field": "total", "dir": "desc" }]
 * }
 * ```
 * `total` is not a column on the base table, so this resolves to an undefined
 * column and fails at the core select builder — the aggregate function is never
 * re-materialized in the `ORDER BY` clause the way it is in the `SELECT` clause.
 * This differs from the report-engine's cube query builder
 * (`ReportServerMode.buildOrderBy`), which sidesteps the problem entirely by
 * re-expanding the full aggregate expression (e.g. `COUNT(o.amount) DESC`)
 * instead of referencing the alias — that path has no equivalent limitation.
 * Until the DSL/`DrizzleCriteria` core select builder gains the same
 * re-expansion, order by one of the `groupBy` fields (a real column) instead of
 * an aggregation alias.
 *
 * ---
 *
 * # AGGREGATION — count / sum / avg / min / max / group
 * The aggregation block is ALWAYS routed to Drizzle's core select builder
 * (RQB does not support aggregations). It is Aurora-owned keys only — never a
 * raw SQL string.
 *
 * ```json
 * {
 *   "aggregation": {
 *     "fields": [
 *       { "fn": "count", "field": "*", "as": "total" },
 *       { "fn": "avg", "field": "salary", "as": "avgSalary" }
 *     ],
 *     "groupBy": ["status"]
 *   }
 * }
 * ```
 *
 * Supported functions: `count`, `sum`, `avg`, `min`, `max`.
 *
 * ---
 *
 * # LIMIT / OFFSET — Pagination
 * ```json
 * { "limit": 20, "offset": 40 }
 * ```
 * - `limit` → maximum number of rows to return.
 * - `offset` → number of rows to skip before returning results.
 *
 * Unlike Sequelize, there is no `distinct`/`col` pair to de-duplicate
 * root-row counts inflated by a join: the DSL's `relations` block never joins
 * in a way that duplicates parent rows (it is a separate query per relation
 * level, RQB-style), so no manual de-duplication flag is needed.
 *
 * ---
 *
 * # VALIDATION CAPS — hard limits enforced by `QueryDslValidator`
 * Every statement is walked by the default-deny whitelist validator BEFORE
 * translation. Two structural caps apply regardless of the caller's own
 * pagination or nesting choices (`@aurorajs.dev/core-back`,
 * `domain/persistence/query-dsl/query-dsl-validator.ts`,
 * `DEFAULT_MAX_LIMIT` / `DEFAULT_MAX_DEPTH`):
 * - **`limit` ≤ 10000** — a `limit` above this value is rejected outright
 *   (closes the unbounded-pagination hole a huge `limit` would otherwise open).
 * - **Nesting `depth` ≤ 10** — applies to the `where` tree (including nested
 *   `and`/`or`/`not` and relation-EXISTS nesting) and to the `relations` block
 *   (including nested `relations.<name>.relations...`). Crafted JSON deeper than
 *   10 levels is rejected with a validation error instead of risking a stack
 *   overflow.
 *
 * Both are process-wide defaults, not per-request configurable from the wire —
 * a statement that violates either cap never reaches the database.
 *
 * ---
 *
 * # END-TO-END EXAMPLES
 * ### Example 1 — Active accounts with roles ordered by role name
 * ```json
 * {
 *   "where": { "status": { "eq": "active" } },
 *   "relations": {
 *     "role": { "order": [{ "field": "name", "dir": "asc" }] }
 *   },
 *   "order": [{ "field": "role.name", "dir": "asc" }],
 *   "limit": 50,
 *   "offset": 0
 * }
 * ```
 *
 * ### Example 2 — Case-insensitive search + range + nested relation
 * ```json
 * {
 *   "where": {
 *     "and": [
 *       { "name": { "iLike": "%aion%" } },
 *       { "createdAt": { "between": ["2025-01-01", "2025-12-31"] } }
 *     ]
 *   },
 *   "relations": {
 *     "engineModel": true,
 *     "fleetAircraft": {
 *       "relations": { "aircraftModel": true }
 *     }
 *   },
 *   "order": [{ "field": "createdAt", "dir": "desc" }]
 * }
 * ```
 *
 * ### Example 3 — Aggregation with group
 * ```json
 * {
 *   "aggregation": {
 *     "fields": [{ "fn": "count", "field": "*", "as": "total" }],
 *     "groupBy": ["status"]
 *   },
 *   "order": [{ "field": "status", "dir": "asc" }]
 * }
 * ```
 *
 * ---
 *
 * # OPERATOR REFERENCE
 * - **Logical**:      and, or, not
 * - **Equality**:     eq, ne, isNull
 * - **Comparison**:   gt, gte, lt, lte
 * - **Ranges**:        between
 * - **Sets**:         in, notIn
 * - **Patterns**:     iLike
 * - **Arrays**:       contains, overlap
 * - **Aggregation**:  count, sum, avg, min, max (with optional groupBy)
 *
 * Any operator or key NOT in this list is rejected by the default-deny
 * whitelist validator before the query is translated — including MySQL-only
 * fossils Sequelize used to accept (`IndexHints`) and any raw-SQL escape hatch
 * (`literal`, `fn`, `col`). See `openspec/specs/aurora-query-dsl/spec.md` for
 * the full normative contract.
 */
export type QueryStatementInput = {
  aggregation?: InputMaybe<Scalars['JSON']['input']>;
  limit?: InputMaybe<Scalars['GraphQLInt']['input']>;
  offset?: InputMaybe<Scalars['GraphQLInt']['input']>;
  order?: InputMaybe<Scalars['JSON']['input']>;
  relations?: InputMaybe<Scalars['JSON']['input']>;
  where?: InputMaybe<Scalars['JSON']['input']>;
};

export type QueueManagerCreateQueueLoadSnapshotInput = {
  activeJobs: Scalars['GraphQLInt']['input'];
  bucketEnd: Scalars['GraphQLISODateTime']['input'];
  bucketStart: Scalars['GraphQLISODateTime']['input'];
  capacityMs: Scalars['GraphQLInt']['input'];
  completedBusyMs: Scalars['GraphQLInt']['input'];
  completedJobs: Scalars['GraphQLInt']['input'];
  concurrency: Scalars['GraphQLInt']['input'];
  delayedJobs: Scalars['GraphQLInt']['input'];
  failedBusyMs: Scalars['GraphQLInt']['input'];
  failedJobs: Scalars['GraphQLInt']['input'];
  hasPossibleRetentionLoss: Scalars['GraphQLBoolean']['input'];
  id: Scalars['ID']['input'];
  isPaused: Scalars['GraphQLBoolean']['input'];
  maxJobDurationMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  maxQueueWaitMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  pausedJobs: Scalars['GraphQLInt']['input'];
  prioritizedJobs: Scalars['GraphQLInt']['input'];
  queueName: Scalars['GraphQLString']['input'];
  queueWaitMs: Scalars['GraphQLInt']['input'];
  retainedCompletedJobs: Scalars['GraphQLInt']['input'];
  retainedFailedJobs: Scalars['GraphQLInt']['input'];
  retriedJobs: Scalars['GraphQLInt']['input'];
  retryAttempts: Scalars['GraphQLInt']['input'];
  slots: Scalars['GraphQLInt']['input'];
  stalledJobs: Scalars['GraphQLInt']['input'];
  waitingChildrenJobs: Scalars['GraphQLInt']['input'];
  waitingJobs: Scalars['GraphQLInt']['input'];
  workers: Scalars['GraphQLInt']['input'];
};

export enum QueueManagerQueueLoadHistoryRange {
  DAYS_7 = 'DAYS_7',
  DAYS_15 = 'DAYS_15',
  DAYS_30 = 'DAYS_30',
  DAY_1 = 'DAY_1',
}

export enum QueueManagerQueueLoadState {
  BUSY = 'BUSY',
  NO_WORKERS = 'NO_WORKERS',
  RELAXED = 'RELAXED',
  SATURATED = 'SATURATED',
}

export type QueueManagerUpdateQueueLoadSnapshotByIdInput = {
  activeJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  bucketEnd?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  bucketStart?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  capacityMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  completedBusyMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  completedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  concurrency?: InputMaybe<Scalars['GraphQLInt']['input']>;
  delayedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  failedBusyMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  failedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  hasPossibleRetentionLoss?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  isPaused?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  maxJobDurationMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  maxQueueWaitMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  pausedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  prioritizedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  queueName?: InputMaybe<Scalars['GraphQLString']['input']>;
  queueWaitMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retainedCompletedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retainedFailedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retriedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retryAttempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  slots?: InputMaybe<Scalars['GraphQLInt']['input']>;
  stalledJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  waitingChildrenJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  waitingJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  workers?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type QueueManagerUpdateQueueLoadSnapshotsInput = {
  activeJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  bucketEnd?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  bucketStart?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  capacityMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  completedBusyMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  completedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  concurrency?: InputMaybe<Scalars['GraphQLInt']['input']>;
  delayedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  failedBusyMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  failedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  hasPossibleRetentionLoss?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isPaused?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  maxJobDurationMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  maxQueueWaitMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  pausedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  prioritizedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  queueName?: InputMaybe<Scalars['GraphQLString']['input']>;
  queueWaitMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retainedCompletedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retainedFailedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retriedJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retryAttempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  slots?: InputMaybe<Scalars['GraphQLInt']['input']>;
  stalledJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  waitingChildrenJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  waitingJobs?: InputMaybe<Scalars['GraphQLInt']['input']>;
  workers?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ReportingCreateReportCategoryInput = {
  color: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ReportingCreateReportFavoriteInput = {
  accountId: Scalars['ID']['input'];
  isFavorite: Scalars['GraphQLBoolean']['input'];
  reportId: Scalars['ID']['input'];
};

export type ReportingCreateReportInput = {
  categoryId: Scalars['ID']['input'];
  definitionKey: Scalars['GraphQLString']['input'];
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  favoriteIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id: Scalars['ID']['input'];
  isSystem: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  owner?: InputMaybe<Scalars['GraphQLString']['input']>;
  selection: Scalars['JSON']['input'];
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  updateFrequency?: InputMaybe<Scalars['GraphQLString']['input']>;
};

/**
 * Input for the executeReport mutation — execution BY REPORT INSTANCE (design D2).
 * reportId identifies a stored report row; the backend loads its definitionKey +
 * selection and merges them with these runtime-only overrides. There is no
 * client-supplied definitionKey, selection, or open-ended params map.
 */
export type ReportingExecuteReportInput = {
  /**
   * Optional runtime filter overrides. A runtime filter replaces the stored
   * default with the same id; ids not present here keep their stored default.
   */
  filters?: InputMaybe<Array<ReportingReportFilterInput>>;
  /** Optional server-mode pagination: { page, pageSize }. */
  pagination?: InputMaybe<ReportingReportPaginationInput>;
  /** Id of the stored report row to execute. */
  reportId: Scalars['ID']['input'];
  /**
   * Optional runtime sort override. A non-empty list replaces the stored
   * default sort entirely; an empty or absent list keeps the stored default.
   */
  sort?: InputMaybe<Array<ReportingReportSortInput>>;
};

/**
 * A single effective filter: { id, operator, value }. id resolves against the
 * cube's dimensions, measures, or declared filters.
 */
export type ReportingReportFilterInput = {
  id: Scalars['GraphQLString']['input'];
  operator: ReportingReportFilterOperatorEnum;
  value: ReportingReportFilterValueInput;
};

/**
 * Filter operator vocabulary: eq/gte reuse the Aurora Query DSL literals,
 * within is a report-engine-only half-open interval containment operator.
 */
export enum ReportingReportFilterOperatorEnum {
  eq = 'eq',
  gte = 'gte',
  within = 'within',
}

/**
 * One flat value object (not a per-operator union — GraphQL input types cannot
 * express unions). The operator registry entry validates which fields are
 * present for a given operator.
 */
export type ReportingReportFilterValueInput = {
  boolean?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  from?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  number?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  text?: InputMaybe<Scalars['GraphQLString']['input']>;
  to?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

/**
 * Filter widget vocabulary. The only widget today is dateRange, which emits
 * the within operator.
 */
export enum ReportingReportFilterWidgetEnum {
  dateRange = 'dateRange',
}

/** Server-mode pagination input. */
export type ReportingReportPaginationInput = {
  page: Scalars['GraphQLInt']['input'];
  pageSize: Scalars['GraphQLInt']['input'];
};

/** Result delivery mode of a report's underlying cube. */
export enum ReportingReportResultModeEnum {
  client = 'client',
  server = 'server',
}

/** A single sort clause. */
export type ReportingReportSortInput = {
  desc: Scalars['GraphQLBoolean']['input'];
  id: Scalars['GraphQLString']['input'];
};

export type ReportingUpdateReportByIdInput = {
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  favoriteIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id: Scalars['ID']['input'];
  owner?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  updateFrequency?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ReportingUpdateReportCategoriesInput = {
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ReportingUpdateReportCategoryByIdInput = {
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ReportingUpdateReportFavoriteByIdInput = {
  accountId: Scalars['ID']['input'];
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  reportId: Scalars['ID']['input'];
};

export type ReportingUpdateReportsFavoritesInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  reportId?: InputMaybe<Scalars['ID']['input']>;
};

export type ReportingUpdateReportsInput = {
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  favoriteIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id?: InputMaybe<Scalars['ID']['input']>;
  owner?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  updateFrequency?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationCreateSapEventLogInput = {
  attempts: Scalars['GraphQLInt']['input'];
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  lastAttemptAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source: Scalars['GraphQLString']['input'];
  status: SapIntegrationSapEventLogStatusEnum;
  time: Scalars['GraphQLISODateTime']['input'];
  type: Scalars['GraphQLString']['input'];
};

export type SapIntegrationCreateSapPullRecordInput = {
  attempts: Scalars['GraphQLInt']['input'];
  businessObjectCode: Scalars['GraphQLString']['input'];
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  payload: Scalars['JSON']['input'];
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  sapKey: Scalars['GraphQLString']['input'];
  status: SapIntegrationSapPullRecordStatusEnum;
};

export type SapIntegrationCreateSapPullSourceInput = {
  businessObjectCode: Scalars['GraphQLString']['input'];
  changeDateField: Scalars['GraphQLString']['input'];
  changeTimeField: Scalars['GraphQLString']['input'];
  creationDateField: Scalars['GraphQLString']['input'];
  creationTimeField: Scalars['GraphQLString']['input'];
  creationWatermarkDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  creationWatermarkTime?: InputMaybe<Scalars['GraphQLString']['input']>;
  entitySet: Scalars['GraphQLString']['input'];
  expand?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  intervalMinutes: Scalars['GraphQLInt']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  keyField: Scalars['GraphQLString']['input'];
  maxAttempts: Scalars['GraphQLInt']['input'];
  overlapSeconds: Scalars['GraphQLInt']['input'];
  pageSize: Scalars['GraphQLInt']['input'];
  retentionDays: Scalars['GraphQLInt']['input'];
  select?: InputMaybe<Scalars['GraphQLString']['input']>;
  service: Scalars['GraphQLString']['input'];
  watermarkDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  watermarkTime?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationCreateSapSyncErrorInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType: Scalars['GraphQLString']['input'];
  errorMessage: Scalars['GraphQLString']['input'];
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  occurredAt: Scalars['GraphQLISODateTime']['input'];
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source: SapIntegrationSapSyncErrorSourceEnum;
  stage: SapIntegrationSapSyncErrorStageEnum;
};

export type SapIntegrationCreateSapSyncStateInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType: Scalars['GraphQLString']['input'];
  failedCount: Scalars['GraphQLInt']['input'];
  id: Scalars['ID']['input'];
  lastSyncAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  processedCount: Scalars['GraphQLInt']['input'];
};

export enum SapIntegrationSapEventLogStatusEnum {
  DEAD_LETTERED = 'DEAD_LETTERED',
  PROCESSED = 'PROCESSED',
  RECEIVED = 'RECEIVED',
}

export enum SapIntegrationSapPullRecordStatusEnum {
  FAILED = 'FAILED',
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
}

export enum SapIntegrationSapSyncErrorSourceEnum {
  EVENT_MESH = 'EVENT_MESH',
  POLLING = 'POLLING',
}

export enum SapIntegrationSapSyncErrorStageEnum {
  FETCH = 'FETCH',
  PROJECT = 'PROJECT',
}

export type SapIntegrationUpdateSapEventLogByIdInput = {
  attempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  lastAttemptAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<SapIntegrationSapEventLogStatusEnum>;
  time?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  type?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationUpdateSapEventLogsInput = {
  attempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  lastAttemptAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<SapIntegrationSapEventLogStatusEnum>;
  time?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  type?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationUpdateSapPullRecordByIdInput = {
  attempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  businessObjectCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  payload?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  sapKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<SapIntegrationSapPullRecordStatusEnum>;
};

export type SapIntegrationUpdateSapPullRecordsInput = {
  attempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  businessObjectCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  sapKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<SapIntegrationSapPullRecordStatusEnum>;
};

export type SapIntegrationUpdateSapPullSourceByIdInput = {
  businessObjectCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  changeDateField?: InputMaybe<Scalars['GraphQLString']['input']>;
  changeTimeField?: InputMaybe<Scalars['GraphQLString']['input']>;
  creationDateField?: InputMaybe<Scalars['GraphQLString']['input']>;
  creationTimeField?: InputMaybe<Scalars['GraphQLString']['input']>;
  creationWatermarkDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  creationWatermarkTime?: InputMaybe<Scalars['GraphQLString']['input']>;
  entitySet?: InputMaybe<Scalars['GraphQLString']['input']>;
  expand?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  intervalMinutes?: InputMaybe<Scalars['GraphQLInt']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  keyField?: InputMaybe<Scalars['GraphQLString']['input']>;
  maxAttempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  overlapSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  pageSize?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retentionDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  select?: InputMaybe<Scalars['GraphQLString']['input']>;
  service?: InputMaybe<Scalars['GraphQLString']['input']>;
  watermarkDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  watermarkTime?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationUpdateSapPullSourcesInput = {
  businessObjectCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  changeDateField?: InputMaybe<Scalars['GraphQLString']['input']>;
  changeTimeField?: InputMaybe<Scalars['GraphQLString']['input']>;
  creationDateField?: InputMaybe<Scalars['GraphQLString']['input']>;
  creationTimeField?: InputMaybe<Scalars['GraphQLString']['input']>;
  creationWatermarkDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  creationWatermarkTime?: InputMaybe<Scalars['GraphQLString']['input']>;
  entitySet?: InputMaybe<Scalars['GraphQLString']['input']>;
  expand?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  intervalMinutes?: InputMaybe<Scalars['GraphQLInt']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  keyField?: InputMaybe<Scalars['GraphQLString']['input']>;
  maxAttempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  overlapSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  pageSize?: InputMaybe<Scalars['GraphQLInt']['input']>;
  retentionDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  select?: InputMaybe<Scalars['GraphQLString']['input']>;
  service?: InputMaybe<Scalars['GraphQLString']['input']>;
  watermarkDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  watermarkTime?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationUpdateSapSyncErrorByIdInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  occurredAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<SapIntegrationSapSyncErrorSourceEnum>;
  stage?: InputMaybe<SapIntegrationSapSyncErrorStageEnum>;
};

export type SapIntegrationUpdateSapSyncErrorsInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  occurredAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<SapIntegrationSapSyncErrorSourceEnum>;
  stage?: InputMaybe<SapIntegrationSapSyncErrorStageEnum>;
};

export type SapIntegrationUpdateSapSyncStateByIdInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  failedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  lastSyncAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  processedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type SapIntegrationUpdateSapSyncStatesInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  failedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  lastSyncAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  processedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type StorageAccountFileManagerFileInput = {
  containerName?: InputMaybe<Scalars['GraphQLString']['input']>;
  filename: Scalars['GraphQLString']['input'];
  relativePathSegments: Array<Scalars['GraphQLString']['input']>;
};

export type StorageAccountFileManagerFileUploadedInput = {
  containerName?: InputMaybe<Scalars['GraphQLString']['input']>;
  file: Scalars['Upload']['input'];
  id: Scalars['ID']['input'];
  relativePathSegments: Array<Scalars['GraphQLString']['input']>;
};

export type ToolsAskAssistantInput = {
  conversationId: Scalars['ID']['input'];
  form?: InputMaybe<ToolsAssistantFormSnapshotInput>;
  lang: Scalars['GraphQLString']['input'];
  question: Scalars['GraphQLString']['input'];
  route?: InputMaybe<Scalars['GraphQLString']['input']>;
  screen?: InputMaybe<ToolsAssistantScreenInput>;
  sectionIds: Array<Scalars['GraphQLString']['input']>;
};

export enum ToolsAssistantConversationCoverageEnum {
  ANSWERED = 'ANSWERED',
  NOT_FOUND = 'NOT_FOUND',
  PARTIAL = 'PARTIAL',
}

export enum ToolsAssistantConversationFeedbackEnum {
  NOT_USEFUL = 'NOT_USEFUL',
  USEFUL = 'USEFUL',
}

export enum ToolsAssistantConversationFeedbackReasonEnum {
  INCORRECT = 'INCORRECT',
  MISSING_INFO = 'MISSING_INFO',
  UNCLEAR = 'UNCLEAR',
}

export enum ToolsAssistantConversationModelHostingEnum {
  HOSTED = 'HOSTED',
  SELF_HOSTED = 'SELF_HOSTED',
}

export type ToolsAssistantFormFieldInput = {
  errors: Array<Scalars['GraphQLString']['input']>;
  isDisabled: Scalars['Boolean']['input'];
  isEmpty: Scalars['Boolean']['input'];
  isMasked: Scalars['Boolean']['input'];
  isRequired: Scalars['Boolean']['input'];
  kind: Scalars['GraphQLString']['input'];
  label: Scalars['GraphQLString']['input'];
  name: Scalars['GraphQLString']['input'];
  options: Array<ToolsAssistantFormOptionInput>;
  value?: InputMaybe<Scalars['JSON']['input']>;
};

export type ToolsAssistantFormOptionInput = {
  label: Scalars['GraphQLString']['input'];
  value: Scalars['GraphQLString']['input'];
};

export type ToolsAssistantFormSnapshotInput = {
  fields: Array<ToolsAssistantFormFieldInput>;
  formId: Scalars['GraphQLString']['input'];
  mode: Scalars['GraphQLString']['input'];
};

export type ToolsAssistantScreenActionInput = {
  available: Scalars['Boolean']['input'];
  label: Scalars['GraphQLString']['input'];
  missingConditions: Array<Scalars['GraphQLString']['input']>;
};

export type ToolsAssistantScreenFactInput = {
  label: Scalars['GraphQLString']['input'];
  value: Scalars['GraphQLString']['input'];
};

export type ToolsAssistantScreenInput = {
  actions?: InputMaybe<Array<ToolsAssistantScreenActionInput>>;
  facts?: InputMaybe<Array<ToolsAssistantScreenFactInput>>;
  issues?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  rows?: InputMaybe<Array<ToolsAssistantScreenTableInput>>;
  screenId: Scalars['GraphQLString']['input'];
  status?: InputMaybe<ToolsAssistantScreenStatusInput>;
};

export type ToolsAssistantScreenRowInput = {
  label: Scalars['GraphQLString']['input'];
  warnings: Array<Scalars['GraphQLString']['input']>;
};

export type ToolsAssistantScreenStatusInput = {
  label: Scalars['GraphQLString']['input'];
};

export type ToolsAssistantScreenTableInput = {
  count: Scalars['GraphQLInt']['input'];
  label: Scalars['GraphQLString']['input'];
  rows: Array<ToolsAssistantScreenRowInput>;
};

export type ToolsCreateAssistantConversationInput = {
  accountId: Scalars['ID']['input'];
  accountUsername?: InputMaybe<Scalars['GraphQLString']['input']>;
  answer: Scalars['GraphQLString']['input'];
  citedSectionIds: Array<Scalars['GraphQLString']['input']>;
  conversationId: Scalars['ID']['input'];
  coverage: ToolsAssistantConversationCoverageEnum;
  estimatedCost?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  feedback?: InputMaybe<ToolsAssistantConversationFeedbackEnum>;
  feedbackReason?: InputMaybe<ToolsAssistantConversationFeedbackReasonEnum>;
  id: Scalars['ID']['input'];
  inputTokens: Scalars['GraphQLInt']['input'];
  isTourCompleted: Scalars['GraphQLBoolean']['input'];
  lang: Scalars['GraphQLString']['input'];
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  modelHosting?: InputMaybe<ToolsAssistantConversationModelHostingEnum>;
  offeredActionIds: Array<Scalars['GraphQLString']['input']>;
  openedActionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  outputTokens: Scalars['GraphQLInt']['input'];
  question: Scalars['GraphQLString']['input'];
  sentSectionIds: Array<Scalars['GraphQLString']['input']>;
};

export type ToolsCreateAssistantUsageInput = {
  accountId: Scalars['ID']['input'];
  accountUsername?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  inputTokens: Scalars['GraphQLInt']['input'];
  outputTokens: Scalars['GraphQLInt']['input'];
  period: Scalars['GraphQLString']['input'];
};

export type ToolsCreateAssistantUsagePolicyInput = {
  id: Scalars['ID']['input'];
  monthlyTokenLimit: Scalars['GraphQLInt']['input'];
  roleId: Scalars['ID']['input'];
};

export type ToolsCreateCustomFieldDefinitionInput = {
  classes?: InputMaybe<Scalars['GraphQLString']['input']>;
  filterable: Scalars['GraphQLBoolean']['input'];
  groupId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  key: Scalars['GraphQLString']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  required: Scalars['GraphQLBoolean']['input'];
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchable: Scalars['GraphQLBoolean']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type: ToolsCustomFieldDefinitionTypeEnum;
};

export type ToolsCreateCustomFieldEntityInput = {
  entityType: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsCreateCustomFieldGroupInput = {
  code: Scalars['GraphQLString']['input'];
  entityTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  headerClasses?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isTab: Scalars['GraphQLBoolean']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsCreateCustomFieldOptionInput = {
  code: Scalars['GraphQLString']['input'];
  definitionId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
};

export type ToolsCreateFileStorageInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  provider: ToolsFileStorageProviderEnum;
  secret: Scalars['GraphQLString']['input'];
};

export type ToolsCreateKeyValueInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isCached: Scalars['GraphQLBoolean']['input'];
  key: Scalars['GraphQLString']['input'];
  type: ToolsKeyValueTypeEnum;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsCreateMailboxInput = {
  address: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  inboundProvider?: InputMaybe<ToolsMailboxInboundProviderEnum>;
  inboundSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
  name: Scalars['GraphQLString']['input'];
  outboundProvider?: InputMaybe<ToolsMailboxOutboundProviderEnum>;
  outboundSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
  senderName?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsCreateMigrationInput = {
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executionOrder?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isExecuted: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ToolsCreateOwnTableViewInput = {
  isShared?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name: Scalars['GraphQLString']['input'];
  state: Scalars['JSON']['input'];
  tableId: Scalars['GraphQLString']['input'];
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type ToolsCreateProcedureInput = {
  checkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  hash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isExecuted: Scalars['GraphQLBoolean']['input'];
  isUpdated: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type: ToolsProcedureTypeEnum;
  version: Scalars['GraphQLInt']['input'];
};

export type ToolsCreateTableViewInput = {
  activeViewId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  isDefault: Scalars['GraphQLBoolean']['input'];
  isShared: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  ownerAccountId?: InputMaybe<Scalars['ID']['input']>;
  state: Scalars['JSON']['input'];
  tableId: Scalars['GraphQLString']['input'];
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export enum ToolsCustomFieldDefinitionTypeEnum {
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  ENCRYPTED = 'ENCRYPTED',
  MULTISELECT = 'MULTISELECT',
  NUMBER = 'NUMBER',
  SELECT = 'SELECT',
  TEXT = 'TEXT',
}

export enum ToolsFileStorageProviderEnum {
  SFTP = 'SFTP',
}

export enum ToolsFileStorageStatusEnum {
  CONFIGURED = 'CONFIGURED',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  VERIFIED = 'VERIFIED',
}

export enum ToolsKeyValueTypeEnum {
  ARRAY = 'ARRAY',
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  NUMBER = 'NUMBER',
  OBJECT = 'OBJECT',
  SECRET = 'SECRET',
  STRING = 'STRING',
  TIME = 'TIME',
  TIMESTAMP = 'TIMESTAMP',
}

export enum ToolsMailboxDirectionEnum {
  INBOUND = 'INBOUND',
  OUTBOUND = 'OUTBOUND',
}

export enum ToolsMailboxInboundProviderEnum {
  GOOGLE = 'GOOGLE',
  IMAP = 'IMAP',
  MICROSOFT_365 = 'MICROSOFT_365',
}

export enum ToolsMailboxInboundStatusEnum {
  CONFIGURED = 'CONFIGURED',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  VERIFIED = 'VERIFIED',
}

export enum ToolsMailboxOutboundProviderEnum {
  GOOGLE = 'GOOGLE',
  MICROSOFT_365 = 'MICROSOFT_365',
  SMTP = 'SMTP',
}

export enum ToolsMailboxOutboundStatusEnum {
  CONFIGURED = 'CONFIGURED',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  VERIFIED = 'VERIFIED',
}

export enum ToolsProcedureTypeEnum {
  FUNCTION = 'FUNCTION',
  PROCEDURE = 'PROCEDURE',
  TRIGGER = 'TRIGGER',
}

export type ToolsRateAssistantAnswerInput = {
  feedback: ToolsAssistantConversationFeedbackEnum;
  feedbackReason?: InputMaybe<ToolsAssistantConversationFeedbackReasonEnum>;
  id: Scalars['ID']['input'];
};

export type ToolsReportAssistantActionInput = {
  id: Scalars['ID']['input'];
  isTourCompleted?: InputMaybe<Scalars['Boolean']['input']>;
  openedActionId: Scalars['GraphQLString']['input'];
};

export type ToolsSetActiveTableViewInput = {
  tableId: Scalars['GraphQLString']['input'];
  viewId?: InputMaybe<Scalars['ID']['input']>;
};

export type ToolsTestConnectionFileStorageInput = {
  /** Identifier of the file storage to test. */
  id: Scalars['ID']['input'];
};

export type ToolsTestInboundConnectionMailboxInput = {
  /** Identifier of the mailbox whose inbound direction is tested. */
  id: Scalars['ID']['input'];
};

export type ToolsTestOutboundConnectionMailboxInput = {
  /** Identifier of the mailbox whose outbound direction is tested. */
  id: Scalars['ID']['input'];
  /** The single e-mail address the test message is sent to. */
  recipient: Scalars['GraphQLString']['input'];
};

export type ToolsTestUnsavedConnectionFileStorageInput = {
  /** Provider whose adapter parses and tests the secret. */
  provider: ToolsFileStorageProviderEnum;
  /** PLAINTEXT JSON secret to test. Validated with the adapter's own parser, as a save would, and never stored, logged or echoed. */
  secret: Scalars['GraphQLString']['input'];
};

export type ToolsTestUnsavedInboundConnectionMailboxInput = {
  /** The single e-mail address the inbound connection is tested for. */
  address: Scalars['GraphQLString']['input'];
  /** Inbound provider whose adapter parses and tests the secret. */
  provider: ToolsMailboxInboundProviderEnum;
  /** PLAINTEXT JSON secret to test. Validated with the adapter's own parser, as a save would, and never stored, logged or echoed. */
  secret: Scalars['GraphQLString']['input'];
};

export type ToolsTestUnsavedOutboundConnectionMailboxInput = {
  /** The single e-mail address the test message is sent from. */
  address: Scalars['GraphQLString']['input'];
  /** Outbound provider whose adapter parses the secret and builds the one-shot transport. */
  provider: ToolsMailboxOutboundProviderEnum;
  /** The single e-mail address the test message is sent to. */
  recipient: Scalars['GraphQLString']['input'];
  /** PLAINTEXT JSON secret to test. Validated with the adapter's own parser, as a save would, and never stored, logged or echoed. */
  secret: Scalars['GraphQLString']['input'];
};

export type ToolsUpdateAssistantConversationByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  accountUsername?: InputMaybe<Scalars['GraphQLString']['input']>;
  answer?: InputMaybe<Scalars['GraphQLString']['input']>;
  citedSectionIds?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  conversationId?: InputMaybe<Scalars['ID']['input']>;
  coverage?: InputMaybe<ToolsAssistantConversationCoverageEnum>;
  estimatedCost?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  feedback?: InputMaybe<ToolsAssistantConversationFeedbackEnum>;
  feedbackReason?: InputMaybe<ToolsAssistantConversationFeedbackReasonEnum>;
  id: Scalars['ID']['input'];
  inputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  isTourCompleted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lang?: InputMaybe<Scalars['GraphQLString']['input']>;
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  modelHosting?: InputMaybe<ToolsAssistantConversationModelHostingEnum>;
  offeredActionIds?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  openedActionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  outputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  question?: InputMaybe<Scalars['GraphQLString']['input']>;
  sentSectionIds?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type ToolsUpdateAssistantConversationsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  accountUsername?: InputMaybe<Scalars['GraphQLString']['input']>;
  answer?: InputMaybe<Scalars['GraphQLString']['input']>;
  citedSectionIds?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  conversationId?: InputMaybe<Scalars['ID']['input']>;
  coverage?: InputMaybe<ToolsAssistantConversationCoverageEnum>;
  estimatedCost?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  feedback?: InputMaybe<ToolsAssistantConversationFeedbackEnum>;
  feedbackReason?: InputMaybe<ToolsAssistantConversationFeedbackReasonEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  inputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  isTourCompleted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lang?: InputMaybe<Scalars['GraphQLString']['input']>;
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  modelHosting?: InputMaybe<ToolsAssistantConversationModelHostingEnum>;
  offeredActionIds?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  openedActionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  outputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  question?: InputMaybe<Scalars['GraphQLString']['input']>;
  sentSectionIds?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type ToolsUpdateAssistantUsageByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  accountUsername?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  inputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  outputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  period?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateAssistantUsagePoliciesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  monthlyTokenLimit?: InputMaybe<Scalars['GraphQLInt']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type ToolsUpdateAssistantUsagePolicyByIdInput = {
  id: Scalars['ID']['input'];
  monthlyTokenLimit?: InputMaybe<Scalars['GraphQLInt']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type ToolsUpdateAssistantUsagesInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  accountUsername?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  inputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  outputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  period?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateCustomFieldDefinitionByIdInput = {
  classes?: InputMaybe<Scalars['GraphQLString']['input']>;
  filterable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  groupId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  required?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateCustomFieldDefinitionsInput = {
  classes?: InputMaybe<Scalars['GraphQLString']['input']>;
  filterable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  groupId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  required?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateCustomFieldEntitiesInput = {
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateCustomFieldEntityByIdInput = {
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateCustomFieldGroupByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  headerClasses?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isTab?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateCustomFieldGroupsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  headerClasses?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isTab?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateCustomFieldOptionByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  definitionId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
};

export type ToolsUpdateCustomFieldOptionsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  definitionId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
};

export type ToolsUpdateFileStorageByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  provider?: InputMaybe<ToolsFileStorageProviderEnum>;
  secret?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateFileStoragesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  provider?: InputMaybe<ToolsFileStorageProviderEnum>;
  secret?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateKeyValueByIdInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isCached?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<ToolsKeyValueTypeEnum>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateKeyValuesInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isCached?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<ToolsKeyValueTypeEnum>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateMailboxByIdInput = {
  address?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  inboundProvider?: InputMaybe<ToolsMailboxInboundProviderEnum>;
  inboundSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  outboundProvider?: InputMaybe<ToolsMailboxOutboundProviderEnum>;
  outboundSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
  senderName?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateMailboxesInput = {
  address?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  inboundProvider?: InputMaybe<ToolsMailboxInboundProviderEnum>;
  inboundSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  outboundProvider?: InputMaybe<ToolsMailboxOutboundProviderEnum>;
  outboundSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
  senderName?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateMigrationByIdInput = {
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executionOrder?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateMigrationsInput = {
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executionOrder?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateOwnTableViewInput = {
  id: Scalars['ID']['input'];
  isShared?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  state?: InputMaybe<Scalars['JSON']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type ToolsUpdateProcedureByIdInput = {
  checkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  hash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUpdated?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<ToolsProcedureTypeEnum>;
  version?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateProceduresInput = {
  checkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  hash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUpdated?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<ToolsProcedureTypeEnum>;
  version?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateTableViewByIdInput = {
  activeViewId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  isDefault?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isShared?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  ownerAccountId?: InputMaybe<Scalars['ID']['input']>;
  state?: InputMaybe<Scalars['JSON']['input']>;
  tableId?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type ToolsUpdateTableViewsInput = {
  activeViewId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isDefault?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isShared?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  ownerAccountId?: InputMaybe<Scalars['ID']['input']>;
  state?: InputMaybe<Scalars['JSON']['input']>;
  tableId?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamMeAccountPermissionsQueryVariables = Exact<{ [key: string]: never }>;

export type IamMeAccountPermissionsQuery = {
  __typename?: 'Query';
  iamMeAccount: {
    __typename?: 'IamAccount';
    id: string;
    dPermissions: any;
    user?: { __typename?: 'IamUser'; id: string; langId?: string | null } | null;
  };
};

export type CoreLangsQueryVariables = Exact<{ [key: string]: never }>;

export type CoreLangsQuery = {
  __typename?: 'Query';
  coreGetLangs: Array<{ __typename?: 'CoreLang'; id: string; iso6392: string } | null>;
};

export type FixtureItemResolutionErrorStateQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
}>;

export type FixtureItemResolutionErrorStateQuery = {
  __typename?: 'Query';
  automationFindStateMachineState?: {
    __typename?: 'AutomationStateMachineState';
    id: string;
    code: string;
  } | null;
};

export type FixtureItemResolutionPaginateQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
}>;

export type FixtureItemResolutionPaginateQuery = {
  __typename?: 'Query';
  fixturePaginateStatefulItems: {
    __typename?: 'Pagination';
    total: number;
    count: number;
    rows: Array<any | null>;
  };
};

export type FixtureItemResolutionFindQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
}>;

export type FixtureItemResolutionFindQuery = {
  __typename?: 'Query';
  fixtureFindStatefulItemById?: {
    __typename?: 'FixtureStatefulItem';
    id: string;
    code: string;
    channel?: string | null;
    stateId: string;
  } | null;
};

export type FixtureItemResolutionResolveMutationVariables = Exact<{
  payload: FixtureResolveStatefulItemInput;
}>;

export type FixtureItemResolutionResolveMutation = {
  __typename?: 'Mutation';
  fixtureResolveStatefulItem?: {
    __typename?: 'FixtureStatefulItem';
    id: string;
    stateId: string;
    quantity?: number | null;
    photo?: any | null;
  } | null;
};
