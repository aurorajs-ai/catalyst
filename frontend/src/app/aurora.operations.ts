import type * as Types from './aurora.types';

/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> =
  T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type OAuthCreateImpersonateTokenMutationVariables = Exact<{
  payload: Types.OAuthCreateImpersonateTokenInput;
}>;

export type OAuthCreateImpersonateTokenMutation = {
  oAuthCreateImpersonateToken: { accessToken: string; tokenType: string; expiresIn: number };
};

export type CoreGetLangsQueryVariables = Exact<{ [key: string]: never }>;

export type CoreGetLangsQuery = {
  coreGetLangs: Array<{
    id: string;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CoreLangDir;
    sort: number | null;
    isActive: boolean;
  } | null>;
};

export type ManualIndexQueryVariables = Exact<{
  lang: string;
}>;

export type ManualIndexQuery = {
  manualIndex: Array<{
    id: string;
    title: string;
    route: string | null;
    actions: Array<{
      id: string;
      route: string;
      kind: string;
      label: string;
      tourId: string | null;
      detailMode: string | null;
    }>;
    tour: {
      id: string;
      title: string;
      screen: string | null;
      steps: Array<{ target: string; title: string; text: string }>;
    } | null;
  }>;
};

export type ManualSearchQueryVariables = Exact<{
  lang: string;
  query: string;
  isFailureLogged?: boolean | null | undefined;
  route?: string | null | undefined;
}>;

export type ManualSearchQuery = {
  manualSearch: Array<{
    id: string;
    chapterId: string;
    title: string;
    route: string | null;
    excerpt: string;
  }>;
};

export type ManualReportSearchNoClickMutationVariables = Exact<{
  lang: string;
  query: string;
}>;

export type ManualReportSearchNoClickMutation = { manualReportSearchNoClick: boolean };

export type ManualChapterQueryVariables = Exact<{
  lang: string;
  id: string;
}>;

export type ManualChapterQuery = {
  manualChapter: {
    id: string;
    title: string;
    sections: Array<{ id: string; title: string; html: string }>;
  };
};

export type AuditingDataChangeFieldsFragment = {
  rowId: number;
  event: Types.AuditingDataChangeEventEnum;
  modelPath: string;
  modelName: string;
  auditableId: string | null;
  oldValue: any;
  newValue: any;
  actorKind: Types.AuditingDataChangeActorKindEnum | null;
  actorId: string | null;
  impersonatedBy: string | null;
  tenantIds: Array<string>;
  correlationId: string;
  createdAt: string;
};

export type AuditingPaginateDataChangesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingPaginateDataChangesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AuditingGetDataChangesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingGetDataChangesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    event: Types.AuditingDataChangeEventEnum;
    modelPath: string;
    modelName: string;
    auditableId: string | null;
    oldValue: any;
    newValue: any;
    actorKind: Types.AuditingDataChangeActorKindEnum | null;
    actorId: string | null;
    impersonatedBy: string | null;
    tenantIds: Array<string>;
    correlationId: string;
    createdAt: string;
  } | null>;
};

export type AuditingFindDataChangeByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingFindDataChangeByIdQuery = {
  object: {
    id: string;
    rowId: number;
    event: Types.AuditingDataChangeEventEnum;
    modelPath: string;
    modelName: string;
    auditableId: string | null;
    oldValue: any;
    newValue: any;
    actorKind: Types.AuditingDataChangeActorKindEnum | null;
    actorId: string | null;
    impersonatedBy: string | null;
    tenantIds: Array<string>;
    correlationId: string;
    createdAt: string;
  } | null;
};

export type AuditingFindDataChangeQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingFindDataChangeQuery = {
  object: {
    id: string;
    rowId: number;
    event: Types.AuditingDataChangeEventEnum;
    modelPath: string;
    modelName: string;
    auditableId: string | null;
    oldValue: any;
    newValue: any;
    actorKind: Types.AuditingDataChangeActorKindEnum | null;
    actorId: string | null;
    impersonatedBy: string | null;
    tenantIds: Array<string>;
    correlationId: string;
    createdAt: string;
  } | null;
};

export type AuditingHttpCommunicationFieldsFragment = {
  rowId: number;
  system: string;
  captureLevel: Types.AuditingHttpCommunicationCaptureLevelEnum;
  method: string;
  url: string;
  status: number | null;
  durationMs: number;
  error: string | null;
  actorKind: Types.AuditingHttpCommunicationActorKindEnum | null;
  actorId: string | null;
  impersonatedBy: string | null;
  tenantIds: Array<string>;
  correlationId: string;
  businessKey: string | null;
  requestHeaders: any;
  responseHeaders: any;
  requestBody: string | null;
  responseBody: string | null;
  requestBodySize: number | null;
  responseBodySize: number | null;
  requestBodyTruncated: boolean;
  responseBodyTruncated: boolean;
  startedAt: string;
  createdAt: string;
};

export type AuditingPaginateHttpCommunicationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingPaginateHttpCommunicationsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AuditingGetHttpCommunicationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingGetHttpCommunicationsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    system: string;
    captureLevel: Types.AuditingHttpCommunicationCaptureLevelEnum;
    method: string;
    url: string;
    status: number | null;
    durationMs: number;
    error: string | null;
    actorKind: Types.AuditingHttpCommunicationActorKindEnum | null;
    actorId: string | null;
    impersonatedBy: string | null;
    tenantIds: Array<string>;
    correlationId: string;
    businessKey: string | null;
    requestHeaders: any;
    responseHeaders: any;
    requestBody: string | null;
    responseBody: string | null;
    requestBodySize: number | null;
    responseBodySize: number | null;
    requestBodyTruncated: boolean;
    responseBodyTruncated: boolean;
    startedAt: string;
    createdAt: string;
  } | null>;
};

export type AuditingFindHttpCommunicationByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingFindHttpCommunicationByIdQuery = {
  object: {
    id: string;
    rowId: number;
    system: string;
    captureLevel: Types.AuditingHttpCommunicationCaptureLevelEnum;
    method: string;
    url: string;
    status: number | null;
    durationMs: number;
    error: string | null;
    actorKind: Types.AuditingHttpCommunicationActorKindEnum | null;
    actorId: string | null;
    impersonatedBy: string | null;
    tenantIds: Array<string>;
    correlationId: string;
    businessKey: string | null;
    requestHeaders: any;
    responseHeaders: any;
    requestBody: string | null;
    responseBody: string | null;
    requestBodySize: number | null;
    responseBodySize: number | null;
    requestBodyTruncated: boolean;
    responseBodyTruncated: boolean;
    startedAt: string;
    createdAt: string;
  } | null;
};

export type AuditingFindHttpCommunicationQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AuditingFindHttpCommunicationQuery = {
  object: {
    id: string;
    rowId: number;
    system: string;
    captureLevel: Types.AuditingHttpCommunicationCaptureLevelEnum;
    method: string;
    url: string;
    status: number | null;
    durationMs: number;
    error: string | null;
    actorKind: Types.AuditingHttpCommunicationActorKindEnum | null;
    actorId: string | null;
    impersonatedBy: string | null;
    tenantIds: Array<string>;
    correlationId: string;
    businessKey: string | null;
    requestHeaders: any;
    responseHeaders: any;
    requestBody: string | null;
    responseBody: string | null;
    requestBodySize: number | null;
    responseBodySize: number | null;
    requestBodyTruncated: boolean;
    responseBodyTruncated: boolean;
    startedAt: string;
    createdAt: string;
  } | null;
};

export type AutomationRulesEngineActionTypeFieldsFragment = {
  rowId: number;
  entityId: string;
  code: string;
  label: string;
  parameters: any;
  createdAt: string | null;
  updatedAt: string | null;
  entity: { id: string; rowId: number; entityType: string; label: string } | null;
};

export type AutomationPaginateRulesEngineActionTypesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateRulesEngineActionTypesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetRulesEngineActionTypesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetRulesEngineActionTypesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    parameters: any;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null>;
};

export type AutomationFindRulesEngineActionTypeByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineActionTypeByIdQuery = {
  object: {
    id: string;
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    parameters: any;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationFindRulesEngineActionTypeQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineActionTypeQuery = {
  object: {
    id: string;
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    parameters: any;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationUpdateRulesEngineActionTypeByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateRulesEngineActionTypeByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateRulesEngineActionTypeByIdMutation = {
  automationUpdateRulesEngineActionTypeById: {
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    parameters: any;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationRulesEngineDecisionFieldsFragment = {
  rowId: number;
  entityId: string;
  itemId: string;
  accountId: string | null;
  contentHash: string;
  stoppedAtRuleId: string | null;
  facts: any;
  rules: any;
  createdAt: string | null;
  updatedAt: string | null;
  entity: { id: string; rowId: number; entityType: string; label: string } | null;
  account: {
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
  } | null;
};

export type AutomationPaginateRulesEngineDecisionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateRulesEngineDecisionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetRulesEngineDecisionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetRulesEngineDecisionsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    entityId: string;
    itemId: string;
    accountId: string | null;
    contentHash: string;
    stoppedAtRuleId: string | null;
    facts: any;
    rules: any;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      dAncestorTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
  } | null>;
};

export type AutomationFindRulesEngineDecisionByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineDecisionByIdQuery = {
  object: {
    id: string;
    rowId: number;
    entityId: string;
    itemId: string;
    accountId: string | null;
    contentHash: string;
    stoppedAtRuleId: string | null;
    facts: any;
    rules: any;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      dAncestorTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
  } | null;
};

export type AutomationFindRulesEngineDecisionQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineDecisionQuery = {
  object: {
    id: string;
    rowId: number;
    entityId: string;
    itemId: string;
    accountId: string | null;
    contentHash: string;
    stoppedAtRuleId: string | null;
    facts: any;
    rules: any;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      dAncestorTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
  } | null;
};

export type AutomationRulesEngineDefinitionPanelFieldsFragment = {
  id: string;
  entityId: string;
  name: string;
  description: string | null;
  sort: number;
  columns: Array<{
    id: string;
    kind: Types.AutomationRulesEngineDefinitionColumnKindEnum;
    sort: number;
    fieldId: string | null;
    operatorId: string | null;
    actionTypeId: string | null;
    allowedValues: Array<string> | null;
  } | null> | null;
  rows: Array<{
    id: string;
    sort: number;
    isActive: boolean;
    isStopsEvaluation: boolean;
    cells: Array<{
      id: string;
      columnId: string;
      value: string | null;
      values: Array<string> | null;
      parameters: any;
    } | null> | null;
  } | null> | null;
};

export type AutomationGetRulesEngineDefinitionsForPanelQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetRulesEngineDefinitionsForPanelQuery = {
  objects: Array<{
    id: string;
    entityId: string;
    name: string;
    description: string | null;
    sort: number;
    columns: Array<{
      id: string;
      kind: Types.AutomationRulesEngineDefinitionColumnKindEnum;
      sort: number;
      fieldId: string | null;
      operatorId: string | null;
      actionTypeId: string | null;
      allowedValues: Array<string> | null;
    } | null> | null;
    rows: Array<{
      id: string;
      sort: number;
      isActive: boolean;
      isStopsEvaluation: boolean;
      cells: Array<{
        id: string;
        columnId: string;
        value: string | null;
        values: Array<string> | null;
        parameters: any;
      } | null> | null;
    } | null> | null;
  } | null>;
};

export type AutomationSaveRulesEngineDefinitionMutationVariables = Exact<{
  payload: Types.AutomationSaveRulesEngineDefinitionInput;
}>;

export type AutomationSaveRulesEngineDefinitionMutation = {
  automationSaveRulesEngineDefinition: {
    id: string;
    entityId: string;
    name: string;
    description: string | null;
    sort: number;
    columns: Array<{
      id: string;
      kind: Types.AutomationRulesEngineDefinitionColumnKindEnum;
      sort: number;
      fieldId: string | null;
      operatorId: string | null;
      actionTypeId: string | null;
      allowedValues: Array<string> | null;
    } | null> | null;
    rows: Array<{
      id: string;
      sort: number;
      isActive: boolean;
      isStopsEvaluation: boolean;
      cells: Array<{
        id: string;
        columnId: string;
        value: string | null;
        values: Array<string> | null;
        parameters: any;
      } | null> | null;
    } | null> | null;
  } | null;
};

export type AutomationDeleteRulesEngineDefinitionForPanelMutationVariables = Exact<{
  id: string | number;
}>;

export type AutomationDeleteRulesEngineDefinitionForPanelMutation = {
  automationDeleteRulesEngineDefinitionById: { id: string } | null;
};

export type AutomationReorderRulesEngineDefinitionMutationVariables = Exact<{
  payload: Types.AutomationReorderRulesEngineDefinitionInput;
}>;

export type AutomationReorderRulesEngineDefinitionMutation = {
  automationReorderRulesEngineDefinition: boolean;
};

export type AutomationReorderRulesEngineDefinitionRowMutationVariables = Exact<{
  payload: Types.AutomationReorderRulesEngineDefinitionRowInput;
}>;

export type AutomationReorderRulesEngineDefinitionRowMutation = {
  automationReorderRulesEngineDefinitionRow: boolean;
};

export type AutomationGetOptionsRulesEngineEntityQueryVariables = Exact<{
  payload: Types.AutomationGetOptionsRulesEngineEntityInput;
}>;

export type AutomationGetOptionsRulesEngineEntityQuery = {
  automationGetOptionsRulesEngineEntity: Array<{ code: string; label: string }>;
};

export type AutomationRulesEngineEntityFieldsFragment = {
  rowId: number;
  entityType: string;
  label: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AutomationPaginateRulesEngineEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateRulesEngineEntitiesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetRulesEngineEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetRulesEngineEntitiesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    entityType: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type AutomationFindRulesEngineEntityByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineEntityByIdQuery = {
  object: {
    id: string;
    rowId: number;
    entityType: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationFindRulesEngineEntityQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineEntityQuery = {
  object: {
    id: string;
    rowId: number;
    entityType: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationUpdateRulesEngineEntityByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateRulesEngineEntityByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateRulesEngineEntityByIdMutation = {
  automationUpdateRulesEngineEntityById: {
    rowId: number;
    entityType: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationRulesEngineFieldFieldsFragment = {
  rowId: number;
  entityId: string;
  code: string;
  label: string;
  valueType: Types.AutomationRulesEngineFieldValueTypeEnum;
  isLine: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  entity: { id: string; rowId: number; entityType: string; label: string } | null;
};

export type AutomationPaginateRulesEngineFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateRulesEngineFieldsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetRulesEngineFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetRulesEngineFieldsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    valueType: Types.AutomationRulesEngineFieldValueTypeEnum;
    isLine: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null>;
};

export type AutomationFindRulesEngineFieldByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineFieldByIdQuery = {
  object: {
    id: string;
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    valueType: Types.AutomationRulesEngineFieldValueTypeEnum;
    isLine: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationFindRulesEngineFieldQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineFieldQuery = {
  object: {
    id: string;
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    valueType: Types.AutomationRulesEngineFieldValueTypeEnum;
    isLine: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationUpdateRulesEngineFieldByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateRulesEngineFieldByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateRulesEngineFieldByIdMutation = {
  automationUpdateRulesEngineFieldById: {
    rowId: number;
    entityId: string;
    code: string;
    label: string;
    valueType: Types.AutomationRulesEngineFieldValueTypeEnum;
    isLine: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    entity: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationRulesEngineOperatorFieldsFragment = {
  rowId: number;
  code: string;
  label: string;
  valueKind: Types.AutomationRulesEngineOperatorValueKindEnum;
  valueTypes: Array<string>;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AutomationPaginateRulesEngineOperatorsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateRulesEngineOperatorsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetRulesEngineOperatorsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetRulesEngineOperatorsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    label: string;
    valueKind: Types.AutomationRulesEngineOperatorValueKindEnum;
    valueTypes: Array<string>;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type AutomationFindRulesEngineOperatorByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineOperatorByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    label: string;
    valueKind: Types.AutomationRulesEngineOperatorValueKindEnum;
    valueTypes: Array<string>;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationFindRulesEngineOperatorQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindRulesEngineOperatorQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    label: string;
    valueKind: Types.AutomationRulesEngineOperatorValueKindEnum;
    valueTypes: Array<string>;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationUpdateRulesEngineOperatorByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateRulesEngineOperatorByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateRulesEngineOperatorByIdMutation = {
  automationUpdateRulesEngineOperatorById: {
    rowId: number;
    code: string;
    label: string;
    valueKind: Types.AutomationRulesEngineOperatorValueKindEnum;
    valueTypes: Array<string>;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationStateMachineCategoryFieldsFragment = {
  rowId: number;
  machineId: string;
  code: string;
  label: string;
  sort: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  machine: { id: string; rowId: number; entityType: string; label: string } | null;
};

export type AutomationPaginateStateMachineCategoriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateStateMachineCategoriesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetStateMachineCategoriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetStateMachineCategoriesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    machineId: string;
    code: string;
    label: string;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null>;
};

export type AutomationFindStateMachineCategoryByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineCategoryByIdQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    code: string;
    label: string;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationFindStateMachineCategoryQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineCategoryQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    code: string;
    label: string;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationUpdateStateMachineCategoryByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateStateMachineCategoryByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateStateMachineCategoryByIdMutation = {
  automationUpdateStateMachineCategoryById: {
    rowId: number;
    machineId: string;
    code: string;
    label: string;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
  } | null;
};

export type AutomationStateMachineHistoryFieldsFragment = {
  rowId: number;
  machineId: string;
  itemId: string;
  fromStateId: string | null;
  toStateId: string;
  accountId: string | null;
  isAutomatic: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  machine: { id: string; rowId: number; entityType: string; label: string } | null;
  fromState: {
    id: string;
    rowId: number;
    code: string;
    nameI18n: any;
    translatedLocales: Array<string> | null;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
  } | null;
  toState: {
    id: string;
    rowId: number;
    code: string;
    nameI18n: any;
    translatedLocales: Array<string> | null;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
  } | null;
};

export type AutomationPaginateStateMachineHistoriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateStateMachineHistoriesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetStateMachineHistoriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetStateMachineHistoriesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    machineId: string;
    itemId: string;
    fromStateId: string | null;
    toStateId: string;
    accountId: string | null;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null>;
};

export type AutomationFindStateMachineHistoryByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineHistoryByIdQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    itemId: string;
    fromStateId: string | null;
    toStateId: string;
    accountId: string | null;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type AutomationFindStateMachineHistoryQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineHistoryQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    itemId: string;
    fromStateId: string | null;
    toStateId: string;
    accountId: string | null;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type AutomationStateMachineMachineFieldsFragment = {
  rowId: number;
  entityType: string;
  field: string;
  label: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AutomationPaginateStateMachineMachinesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateStateMachineMachinesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetStateMachineMachinesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetStateMachineMachinesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    entityType: string;
    field: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type AutomationFindStateMachineMachineByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineMachineByIdQuery = {
  object: {
    id: string;
    rowId: number;
    entityType: string;
    field: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationFindStateMachineMachineQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineMachineQuery = {
  object: {
    id: string;
    rowId: number;
    entityType: string;
    field: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationUpdateStateMachineMachineByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateStateMachineMachineByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateStateMachineMachineByIdMutation = {
  automationUpdateStateMachineMachineById: {
    rowId: number;
    entityType: string;
    field: string;
    label: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type AutomationStateMachineStateFieldsFragment = {
  rowId: number;
  machineId: string;
  categoryId: string;
  code: string;
  nameI18n: any;
  color: string | null;
  isInitial: boolean;
  isMinimum: boolean;
  sort: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  translatedLocales: Array<string> | null;
  machine: { id: string; rowId: number; entityType: string; label: string } | null;
  category: { id: string; rowId: number; code: string; label: string; sort: number | null } | null;
};

export type AutomationPaginateStateMachineStatesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateStateMachineStatesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetStateMachineStatesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetStateMachineStatesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    machineId: string;
    categoryId: string;
    code: string;
    nameI18n: any;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    category: {
      id: string;
      rowId: number;
      code: string;
      label: string;
      sort: number | null;
    } | null;
  } | null>;
};

export type AutomationFindStateMachineStateByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineStateByIdQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    categoryId: string;
    code: string;
    nameI18n: any;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    category: {
      id: string;
      rowId: number;
      code: string;
      label: string;
      sort: number | null;
    } | null;
  } | null;
};

export type AutomationFindStateMachineStateQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineStateQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    categoryId: string;
    code: string;
    nameI18n: any;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    category: {
      id: string;
      rowId: number;
      code: string;
      label: string;
      sort: number | null;
    } | null;
  } | null;
};

export type AutomationCreateStateMachineStateMutationVariables = Exact<{
  payload: Types.AutomationCreateStateMachineStateInput;
}>;

export type AutomationCreateStateMachineStateMutation = {
  automationCreateStateMachineState: {
    rowId: number;
    machineId: string;
    categoryId: string;
    code: string;
    nameI18n: any;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    category: {
      id: string;
      rowId: number;
      code: string;
      label: string;
      sort: number | null;
    } | null;
  } | null;
};

export type AutomationUpdateStateMachineStateByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateStateMachineStateByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateStateMachineStateByIdMutation = {
  automationUpdateStateMachineStateById: {
    rowId: number;
    machineId: string;
    categoryId: string;
    code: string;
    nameI18n: any;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    category: {
      id: string;
      rowId: number;
      code: string;
      label: string;
      sort: number | null;
    } | null;
  } | null;
};

export type AutomationDeleteStateMachineStateByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationDeleteStateMachineStateByIdMutation = {
  automationDeleteStateMachineStateById: {
    rowId: number;
    machineId: string;
    categoryId: string;
    code: string;
    nameI18n: any;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    category: {
      id: string;
      rowId: number;
      code: string;
      label: string;
      sort: number | null;
    } | null;
  } | null;
};

export type AutomationStateMachineTransitionRoleFieldsFragment = {
  stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
  role: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
  } | null;
};

export type AutomationPaginateStateMachineTransitionRolesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateStateMachineTransitionRolesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetStateMachineTransitionRolesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetStateMachineTransitionRolesQuery = {
  objects: Array<{
    stateMachineTransitionId: string;
    roleId: string;
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type AutomationFindStateMachineTransitionRoleByIdQueryVariables = Exact<{
  stateMachineTransitionId?: string | number | null | undefined;
  roleId?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineTransitionRoleByIdQuery = {
  object: {
    stateMachineTransitionId: string;
    roleId: string;
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type AutomationFindStateMachineTransitionRoleQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineTransitionRoleQuery = {
  object: {
    stateMachineTransitionId: string;
    roleId: string;
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type AutomationCreateStateMachineTransitionRoleMutationVariables = Exact<{
  payload: Types.AutomationCreateStateMachineTransitionRoleInput;
}>;

export type AutomationCreateStateMachineTransitionRoleMutation = {
  automationCreateStateMachineTransitionRole: {
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type AutomationCreateStateMachineTransitionRolesMutationVariables = Exact<{
  payload:
    | Array<Types.AutomationCreateStateMachineTransitionRoleInput | null | undefined>
    | Types.AutomationCreateStateMachineTransitionRoleInput;
}>;

export type AutomationCreateStateMachineTransitionRolesMutation = {
  automationCreateStateMachineTransitionRoles: boolean;
};

export type AutomationUpdateStateMachineTransitionRoleByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateStateMachineTransitionRoleByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateStateMachineTransitionRoleByIdMutation = {
  automationUpdateStateMachineTransitionRoleById: {
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type AutomationUpdateStateMachineTransitionRolesMutationVariables = Exact<{
  payload: Types.AutomationUpdateStateMachineTransitionRolesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateStateMachineTransitionRolesMutation = {
  automationUpdateStateMachineTransitionRoles: Array<{
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type AutomationDeleteStateMachineTransitionRoleByIdMutationVariables = Exact<{
  stateMachineTransitionId: string | number;
  roleId: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationDeleteStateMachineTransitionRoleByIdMutation = {
  automationDeleteStateMachineTransitionRoleById: {
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type AutomationDeleteStateMachineTransitionRolesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationDeleteStateMachineTransitionRolesMutation = {
  automationDeleteStateMachineTransitionRoles: Array<{
    stateMachineTransition: { id: string; rowId: number; isAutomatic: boolean } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type AutomationStateMachineTransitionFieldsFragment = {
  rowId: number;
  machineId: string;
  fromStateId: string;
  toStateId: string;
  isAutomatic: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  machine: { id: string; rowId: number; entityType: string; label: string } | null;
  fromState: {
    id: string;
    rowId: number;
    code: string;
    nameI18n: any;
    translatedLocales: Array<string> | null;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
  } | null;
  toState: {
    id: string;
    rowId: number;
    code: string;
    nameI18n: any;
    translatedLocales: Array<string> | null;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
  } | null;
  roles: Array<{
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
  } | null> | null;
};

export type AutomationPaginateStateMachineTransitionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationPaginateStateMachineTransitionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type AutomationGetStateMachineTransitionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationGetStateMachineTransitionsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    machineId: string;
    fromStateId: string;
    toStateId: string;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null>;
};

export type AutomationFindStateMachineTransitionByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineTransitionByIdQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    fromStateId: string;
    toStateId: string;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type AutomationFindStateMachineTransitionQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationFindStateMachineTransitionQuery = {
  object: {
    id: string;
    rowId: number;
    machineId: string;
    fromStateId: string;
    toStateId: string;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type AutomationCreateStateMachineTransitionMutationVariables = Exact<{
  payload: Types.AutomationCreateStateMachineTransitionInput;
}>;

export type AutomationCreateStateMachineTransitionMutation = {
  automationCreateStateMachineTransition: {
    rowId: number;
    machineId: string;
    fromStateId: string;
    toStateId: string;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type AutomationUpdateStateMachineTransitionByIdMutationVariables = Exact<{
  payload: Types.AutomationUpdateStateMachineTransitionByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationUpdateStateMachineTransitionByIdMutation = {
  automationUpdateStateMachineTransitionById: {
    rowId: number;
    machineId: string;
    fromStateId: string;
    toStateId: string;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type AutomationDeleteStateMachineTransitionByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type AutomationDeleteStateMachineTransitionByIdMutation = {
  automationDeleteStateMachineTransitionById: {
    rowId: number;
    machineId: string;
    fromStateId: string;
    toStateId: string;
    isAutomatic: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    machine: { id: string; rowId: number; entityType: string; label: string } | null;
    fromState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    toState: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalBusinessPartnerLegalEntityFieldsFragment = {
  businessPartner: {
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null;
  legalEntity: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
  } | null;
};

export type BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetBusinessPartnersLegalEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetBusinessPartnersLegalEntitiesQuery = {
  objects: Array<{
    businessPartnerId: string;
    legalEntityId: string;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdQueryVariables = Exact<{
  businessPartnerId?: string | number | null | undefined;
  legalEntityId?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdQuery = {
  object: {
    businessPartnerId: string;
    legalEntityId: string;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindBusinessPartnerLegalEntityQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindBusinessPartnerLegalEntityQuery = {
  object: {
    businessPartnerId: string;
    legalEntityId: string;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreateBusinessPartnerLegalEntityMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput;
}>;

export type BusinessPartnerPortalCreateBusinessPartnerLegalEntityMutation = {
  businessPartnerPortalCreateBusinessPartnerLegalEntity: {
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesMutationVariables = Exact<{
  payload:
    | Array<Types.BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput | null | undefined>
    | Types.BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput;
}>;

export type BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesMutation = {
  businessPartnerPortalCreateBusinessPartnersLegalEntities: boolean;
};

export type BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdMutation = {
  businessPartnerPortalUpdateBusinessPartnerLegalEntityById: {
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesMutation = {
  businessPartnerPortalUpdateBusinessPartnersLegalEntities: Array<{
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdMutationVariables = Exact<{
  businessPartnerId: string | number;
  legalEntityId: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdMutation = {
  businessPartnerPortalDeleteBusinessPartnerLegalEntityById: {
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesMutation = {
  businessPartnerPortalDeleteBusinessPartnersLegalEntities: Array<{
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalBusinessPartnerFieldsFragment = {
  tenantId: string;
  rowId: number;
  externalId: string | null;
  type: Array<string>;
  tin: string | null;
  tinKeys: Array<string> | null;
  purchasesFiscalPositionId: string | null;
  email: string | null;
  website: string | null;
  phone: string | null;
  phoneCountryPrefix: string | null;
  phoneSanitized: string | null;
  meta: any;
  createdAt: string | null;
  updatedAt: string | null;
  tenant: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
  } | null;
  purchasesFiscalPosition: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
  } | null;
  legalEntities: Array<{
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    isActive: boolean;
    meta: any;
  } | null> | null;
};

export type BusinessPartnerPortalPaginateBusinessPartnersQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateBusinessPartnersQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetBusinessPartnersQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetBusinessPartnersQuery = {
  objects: Array<{
    id: string;
    tenantId: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    purchasesFiscalPositionId: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    purchasesFiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    legalEntities: Array<{
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null> | null;
  } | null>;
};

export type BusinessPartnerPortalFindBusinessPartnerByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindBusinessPartnerByIdQuery = {
  object: {
    id: string;
    tenantId: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    purchasesFiscalPositionId: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    purchasesFiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    legalEntities: Array<{
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalFindBusinessPartnerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindBusinessPartnerQuery = {
  object: {
    id: string;
    tenantId: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    purchasesFiscalPositionId: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    purchasesFiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    legalEntities: Array<{
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalCreateBusinessPartnerMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreateBusinessPartnerInput;
}>;

export type BusinessPartnerPortalCreateBusinessPartnerMutation = {
  businessPartnerPortalCreateBusinessPartner: {
    tenantId: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    purchasesFiscalPositionId: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    purchasesFiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    legalEntities: Array<{
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalUpdateBusinessPartnerByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateBusinessPartnerByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateBusinessPartnerByIdMutation = {
  businessPartnerPortalUpdateBusinessPartnerById: {
    tenantId: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    purchasesFiscalPositionId: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    purchasesFiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    legalEntities: Array<{
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalDeleteBusinessPartnerByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteBusinessPartnerByIdMutation = {
  businessPartnerPortalDeleteBusinessPartnerById: {
    tenantId: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    purchasesFiscalPositionId: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    purchasesFiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    legalEntities: Array<{
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalExtractionFieldFieldsFragment = {
  rowId: number;
  scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
  code: string;
  origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
  context: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type BusinessPartnerPortalPaginateExtractionFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateExtractionFieldsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetExtractionFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetExtractionFieldsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
    code: string;
    origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
    context: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type BusinessPartnerPortalFindExtractionFieldByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindExtractionFieldByIdQuery = {
  object: {
    id: string;
    rowId: number;
    scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
    code: string;
    origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
    context: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalFindExtractionFieldQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindExtractionFieldQuery = {
  object: {
    id: string;
    rowId: number;
    scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
    code: string;
    origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
    context: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalUpdateExtractionFieldByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateExtractionFieldByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateExtractionFieldByIdMutation = {
  businessPartnerPortalUpdateExtractionFieldById: {
    rowId: number;
    scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
    code: string;
    origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
    context: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalExtractionTemplateFieldFieldsFragment = {
  rowId: number;
  extractionFieldId: string;
  isRequired: boolean;
  context: string | null;
  admittedValues: Array<string> | null;
  createdAt: string | null;
  updatedAt: string | null;
  extractionField: {
    id: string;
    rowId: number;
    scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
    code: string;
    origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
    context: string | null;
  } | null;
};

export type BusinessPartnerPortalPaginateExtractionTemplateFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateExtractionTemplateFieldsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetExtractionTemplateFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetExtractionTemplateFieldsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindExtractionTemplateFieldByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindExtractionTemplateFieldByIdQuery = {
  object: {
    id: string;
    rowId: number;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindExtractionTemplateFieldQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindExtractionTemplateFieldQuery = {
  object: {
    id: string;
    rowId: number;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreateExtractionTemplateFieldMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreateExtractionTemplateFieldInput;
}>;

export type BusinessPartnerPortalCreateExtractionTemplateFieldMutation = {
  businessPartnerPortalCreateExtractionTemplateField: {
    rowId: number;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdateExtractionTemplateFieldByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateExtractionTemplateFieldByIdMutation = {
  businessPartnerPortalUpdateExtractionTemplateFieldById: {
    rowId: number;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdateExtractionTemplateFieldsMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateExtractionTemplateFieldsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateExtractionTemplateFieldsMutation = {
  businessPartnerPortalUpdateExtractionTemplateFields: Array<{
    rowId: number;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalDeleteExtractionTemplateFieldByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteExtractionTemplateFieldByIdMutation = {
  businessPartnerPortalDeleteExtractionTemplateFieldById: {
    rowId: number;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalLegalEntityContactFieldsFragment = {
  rowId: number;
  legalEntityId: string;
  name: string;
  email: string;
  langId: string | null;
  notificationTypes: Array<string> | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  legalEntity: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    sendWithUnmatchedTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
  } | null;
  lang: {
    id: string;
    rowId: number;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CommonLangDirEnum;
    sort: number | null;
    isActive: boolean;
  } | null;
};

export type BusinessPartnerPortalPaginateLegalEntityContactsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateLegalEntityContactsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetLegalEntityContactsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetLegalEntityContactsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    legalEntityId: string;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: Array<string> | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    lang: {
      id: string;
      rowId: number;
      name: string;
      image: string | null;
      iso6392: string;
      iso6393: string;
      ietf: string;
      externalId: string | null;
      dir: Types.CommonLangDirEnum;
      sort: number | null;
      isActive: boolean;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindLegalEntityContactByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindLegalEntityContactByIdQuery = {
  object: {
    id: string;
    rowId: number;
    legalEntityId: string;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: Array<string> | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    lang: {
      id: string;
      rowId: number;
      name: string;
      image: string | null;
      iso6392: string;
      iso6393: string;
      ietf: string;
      externalId: string | null;
      dir: Types.CommonLangDirEnum;
      sort: number | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindLegalEntityContactQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindLegalEntityContactQuery = {
  object: {
    id: string;
    rowId: number;
    legalEntityId: string;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: Array<string> | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    lang: {
      id: string;
      rowId: number;
      name: string;
      image: string | null;
      iso6392: string;
      iso6393: string;
      ietf: string;
      externalId: string | null;
      dir: Types.CommonLangDirEnum;
      sort: number | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreateLegalEntityContactMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreateLegalEntityContactInput;
}>;

export type BusinessPartnerPortalCreateLegalEntityContactMutation = {
  businessPartnerPortalCreateLegalEntityContact: {
    rowId: number;
    legalEntityId: string;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: Array<string> | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    lang: {
      id: string;
      rowId: number;
      name: string;
      image: string | null;
      iso6392: string;
      iso6393: string;
      ietf: string;
      externalId: string | null;
      dir: Types.CommonLangDirEnum;
      sort: number | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdateLegalEntityContactByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateLegalEntityContactByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateLegalEntityContactByIdMutation = {
  businessPartnerPortalUpdateLegalEntityContactById: {
    rowId: number;
    legalEntityId: string;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: Array<string> | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    lang: {
      id: string;
      rowId: number;
      name: string;
      image: string | null;
      iso6392: string;
      iso6393: string;
      ietf: string;
      externalId: string | null;
      dir: Types.CommonLangDirEnum;
      sort: number | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdateLegalEntityContactsMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateLegalEntityContactsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateLegalEntityContactsMutation = {
  businessPartnerPortalUpdateLegalEntityContacts: Array<{
    rowId: number;
    legalEntityId: string;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: Array<string> | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    lang: {
      id: string;
      rowId: number;
      name: string;
      image: string | null;
      iso6392: string;
      iso6393: string;
      ietf: string;
      externalId: string | null;
      dir: Types.CommonLangDirEnum;
      sort: number | null;
      isActive: boolean;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalDeleteLegalEntityContactByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteLegalEntityContactByIdMutation = {
  businessPartnerPortalDeleteLegalEntityContactById: {
    rowId: number;
    legalEntityId: string;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: Array<string> | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    lang: {
      id: string;
      rowId: number;
      name: string;
      image: string | null;
      iso6392: string;
      iso6393: string;
      ietf: string;
      externalId: string | null;
      dir: Types.CommonLangDirEnum;
      sort: number | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalLegalEntityExtractionFieldFieldsFragment = {
  rowId: number;
  legalEntityId: string;
  extractionFieldId: string;
  isRequired: boolean;
  context: string | null;
  admittedValues: Array<string> | null;
  createdAt: string | null;
  updatedAt: string | null;
  legalEntity: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    sendWithUnmatchedTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
  } | null;
  extractionField: {
    id: string;
    rowId: number;
    scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
    code: string;
    origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
    context: string | null;
  } | null;
};

export type BusinessPartnerPortalPaginateLegalEntityExtractionFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateLegalEntityExtractionFieldsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetLegalEntityExtractionFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetLegalEntityExtractionFieldsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    legalEntityId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindLegalEntityExtractionFieldByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindLegalEntityExtractionFieldByIdQuery = {
  object: {
    id: string;
    rowId: number;
    legalEntityId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindLegalEntityExtractionFieldQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindLegalEntityExtractionFieldQuery = {
  object: {
    id: string;
    rowId: number;
    legalEntityId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreateLegalEntityExtractionFieldMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreateLegalEntityExtractionFieldInput;
}>;

export type BusinessPartnerPortalCreateLegalEntityExtractionFieldMutation = {
  businessPartnerPortalCreateLegalEntityExtractionField: {
    rowId: number;
    legalEntityId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdMutation = {
  businessPartnerPortalUpdateLegalEntityExtractionFieldById: {
    rowId: number;
    legalEntityId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdateLegalEntityExtractionFieldsMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateLegalEntityExtractionFieldsMutation = {
  businessPartnerPortalUpdateLegalEntityExtractionFields: Array<{
    rowId: number;
    legalEntityId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdMutation = {
  businessPartnerPortalDeleteLegalEntityExtractionFieldById: {
    rowId: number;
    legalEntityId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalLegalEntityFieldsFragment = {
  rowId: number;
  code: string;
  externalId: string | null;
  name: string;
  legalName: string | null;
  tin: string;
  registrationNumber: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postalCode: string | null;
  countryId: string;
  administrativeAreaLevel1Id: string | null;
  administrativeAreaLevel2Id: string | null;
  administrativeAreaLevel3Id: string | null;
  mailboxId: string | null;
  archiveFileStorageId: string | null;
  sendWithUnmatchedTaxes: boolean;
  sendWithAmbiguousTaxes: boolean;
  rowAmountTolerance: number;
  totalAmountTolerance: number;
  isActive: boolean;
  meta: any;
  createdAt: string | null;
  updatedAt: string | null;
  country: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
  } | null;
  administrativeAreaLevel1: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
  } | null;
  administrativeAreaLevel2: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
  } | null;
  administrativeAreaLevel3: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
  } | null;
  mailbox: {
    id: string;
    rowId: number;
    name: string;
    address: string;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
  } | null;
  archiveFileStorage: {
    id: string;
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
  } | null;
  businessPartners: Array<{
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null> | null;
  customFieldValues: Array<{
    id: string;
    definitionId: string;
    valueText: string | null;
    valueNumber: number | null;
    valueDate: string | null;
    valueBoolean: boolean | null;
    valueOptionId: string | null;
    valueOptionIds: Array<string> | null;
  } | null> | null;
};

export type BusinessPartnerPortalPaginateLegalEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateLegalEntitiesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetLegalEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetLegalEntitiesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    mailboxId: string | null;
    archiveFileStorageId: string | null;
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
    mailbox: {
      id: string;
      rowId: number;
      name: string;
      address: string;
      inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
      inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
      outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
      outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    } | null;
    archiveFileStorage: {
      id: string;
      rowId: number;
      name: string;
      provider: Types.ToolsFileStorageProviderEnum;
      status: Types.ToolsFileStorageStatusEnum;
    } | null;
    businessPartners: Array<{
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type BusinessPartnerPortalFindLegalEntityByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindLegalEntityByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    mailboxId: string | null;
    archiveFileStorageId: string | null;
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
    mailbox: {
      id: string;
      rowId: number;
      name: string;
      address: string;
      inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
      inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
      outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
      outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    } | null;
    archiveFileStorage: {
      id: string;
      rowId: number;
      name: string;
      provider: Types.ToolsFileStorageProviderEnum;
      status: Types.ToolsFileStorageStatusEnum;
    } | null;
    businessPartners: Array<{
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalFindLegalEntityQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindLegalEntityQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    mailboxId: string | null;
    archiveFileStorageId: string | null;
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
    mailbox: {
      id: string;
      rowId: number;
      name: string;
      address: string;
      inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
      inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
      outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
      outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    } | null;
    archiveFileStorage: {
      id: string;
      rowId: number;
      name: string;
      provider: Types.ToolsFileStorageProviderEnum;
      status: Types.ToolsFileStorageStatusEnum;
    } | null;
    businessPartners: Array<{
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalCreateLegalEntityMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreateLegalEntityInput;
}>;

export type BusinessPartnerPortalCreateLegalEntityMutation = {
  businessPartnerPortalCreateLegalEntity: {
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    mailboxId: string | null;
    archiveFileStorageId: string | null;
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
    mailbox: {
      id: string;
      rowId: number;
      name: string;
      address: string;
      inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
      inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
      outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
      outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    } | null;
    archiveFileStorage: {
      id: string;
      rowId: number;
      name: string;
      provider: Types.ToolsFileStorageProviderEnum;
      status: Types.ToolsFileStorageStatusEnum;
    } | null;
    businessPartners: Array<{
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalUpdateLegalEntityByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateLegalEntityByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateLegalEntityByIdMutation = {
  businessPartnerPortalUpdateLegalEntityById: {
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    mailboxId: string | null;
    archiveFileStorageId: string | null;
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
    mailbox: {
      id: string;
      rowId: number;
      name: string;
      address: string;
      inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
      inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
      outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
      outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    } | null;
    archiveFileStorage: {
      id: string;
      rowId: number;
      name: string;
      provider: Types.ToolsFileStorageProviderEnum;
      status: Types.ToolsFileStorageStatusEnum;
    } | null;
    businessPartners: Array<{
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalDeleteLegalEntityByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteLegalEntityByIdMutation = {
  businessPartnerPortalDeleteLegalEntityById: {
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    mailboxId: string | null;
    archiveFileStorageId: string | null;
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
    mailbox: {
      id: string;
      rowId: number;
      name: string;
      address: string;
      inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
      inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
      outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
      outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    } | null;
    archiveFileStorage: {
      id: string;
      rowId: number;
      name: string;
      provider: Types.ToolsFileStorageProviderEnum;
      status: Types.ToolsFileStorageStatusEnum;
    } | null;
    businessPartners: Array<{
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalTestMailboxConnectionLegalEntityMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateLegalEntityByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalTestMailboxConnectionLegalEntityMutation = {
  businessPartnerPortalTestMailboxConnectionLegalEntity: {
    success: boolean;
    errorCode: string | null;
    createdFolders: Array<string>;
  };
};

export type BusinessPartnerPortalTestArchiveConnectionLegalEntityMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateLegalEntityByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalTestArchiveConnectionLegalEntityMutation = {
  businessPartnerPortalTestArchiveConnectionLegalEntity: {
    success: boolean;
    errorCode: string | null;
  };
};

export type BusinessPartnerPortalGetArchivingStatusLegalEntityQueryVariables = Exact<{
  [key: string]: never;
}>;

export type BusinessPartnerPortalGetArchivingStatusLegalEntityQuery = {
  businessPartnerPortalGetArchivingStatusLegalEntity: { isEnabled: boolean };
};

export type BusinessPartnerPortalPartnerAddressFieldsFragment = {
  rowId: number;
  externalId: string | null;
  tenantId: string;
  businessPartnerId: string;
  type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
  label: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  postalCode: string | null;
  countryId: string;
  administrativeAreaLevel1Id: string | null;
  administrativeAreaLevel2Id: string | null;
  administrativeAreaLevel3Id: string | null;
  latitude: number | null;
  longitude: number | null;
  isPrimary: boolean;
  isActive: boolean;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  tenant: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
  } | null;
  businessPartner: {
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null;
  country: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
  } | null;
  administrativeAreaLevel1: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
  } | null;
  administrativeAreaLevel2: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
  } | null;
  administrativeAreaLevel3: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
  } | null;
};

export type BusinessPartnerPortalPaginatePartnerAddressesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePartnerAddressesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPartnerAddressesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPartnerAddressesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindPartnerAddressByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerAddressByIdQuery = {
  object: {
    id: string;
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindPartnerAddressQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerAddressQuery = {
  object: {
    id: string;
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreatePartnerAddressMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreatePartnerAddressInput;
}>;

export type BusinessPartnerPortalCreatePartnerAddressMutation = {
  businessPartnerPortalCreatePartnerAddress: {
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePartnerAddressByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerAddressByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePartnerAddressByIdMutation = {
  businessPartnerPortalUpdatePartnerAddressById: {
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalDeletePartnerAddressByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeletePartnerAddressByIdMutation = {
  businessPartnerPortalDeletePartnerAddressById: {
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalPaginatePartnerAddressTenantQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePartnerAddressTenantQuery = {
  businessPartnerPortalPaginatePartnerAddressTenant: Array<{
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindByIdPartnerAddressTenantQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindByIdPartnerAddressTenantQuery = {
  businessPartnerPortalFindByIdPartnerAddressTenant: Array<{
    rowId: number;
    externalId: string | null;
    tenantId: string;
    businessPartnerId: string;
    type: Types.BusinessPartnerPortalPartnerAddressTypeEnum;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string | null;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
    administrativeAreaLevel3: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalCreatePartnerAddressTenantMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerAddressByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalCreatePartnerAddressTenantMutation = {
  businessPartnerPortalCreatePartnerAddressTenant: boolean;
};

export type BusinessPartnerPortalUpdateByIdPartnerAddressTenantMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerAddressByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdateByIdPartnerAddressTenantMutation = {
  businessPartnerPortalUpdateByIdPartnerAddressTenant: boolean;
};

export type BusinessPartnerPortalDeleteByIdPartnerAddressTenantMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerAddressByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteByIdPartnerAddressTenantMutation = {
  businessPartnerPortalDeleteByIdPartnerAddressTenant: boolean;
};

export type BusinessPartnerPortalPartnerContactFieldsFragment = {
  rowId: number;
  tenantId: string;
  businessPartnerId: string;
  firstName: string;
  lastName: string;
  position: string | null;
  department: string | null;
  email: string;
  phone: string | null;
  phoneCountryPrefix: string | null;
  phoneSanitized: string | null;
  mobile: string | null;
  mobileCountryPrefix: string | null;
  mobileSanitized: string | null;
  isPrincipal: boolean;
  isActive: boolean;
  isUser: boolean;
  accountId: string | null;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  tenant: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
  } | null;
  businessPartner: {
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null;
  account: {
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    meta: any;
  } | null;
};

export type BusinessPartnerPortalPaginatePartnerContactsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePartnerContactsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPartnerContactsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPartnerContactsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    tenantId: string;
    businessPartnerId: string;
    firstName: string;
    lastName: string;
    position: string | null;
    department: string | null;
    email: string;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    mobile: string | null;
    mobileCountryPrefix: string | null;
    mobileSanitized: string | null;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindPartnerContactByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerContactByIdQuery = {
  object: {
    id: string;
    rowId: number;
    tenantId: string;
    businessPartnerId: string;
    firstName: string;
    lastName: string;
    position: string | null;
    department: string | null;
    email: string;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    mobile: string | null;
    mobileCountryPrefix: string | null;
    mobileSanitized: string | null;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindPartnerContactQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerContactQuery = {
  object: {
    id: string;
    rowId: number;
    tenantId: string;
    businessPartnerId: string;
    firstName: string;
    lastName: string;
    position: string | null;
    department: string | null;
    email: string;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    mobile: string | null;
    mobileCountryPrefix: string | null;
    mobileSanitized: string | null;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreatePartnerContactMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreatePartnerContactInput;
}>;

export type BusinessPartnerPortalCreatePartnerContactMutation = {
  businessPartnerPortalCreatePartnerContact: {
    rowId: number;
    tenantId: string;
    businessPartnerId: string;
    firstName: string;
    lastName: string;
    position: string | null;
    department: string | null;
    email: string;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    mobile: string | null;
    mobileCountryPrefix: string | null;
    mobileSanitized: string | null;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePartnerContactByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerContactByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePartnerContactByIdMutation = {
  businessPartnerPortalUpdatePartnerContactById: {
    rowId: number;
    tenantId: string;
    businessPartnerId: string;
    firstName: string;
    lastName: string;
    position: string | null;
    department: string | null;
    email: string;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    mobile: string | null;
    mobileCountryPrefix: string | null;
    mobileSanitized: string | null;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePartnerContactsMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerContactsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePartnerContactsMutation = {
  businessPartnerPortalUpdatePartnerContacts: Array<{
    rowId: number;
    tenantId: string;
    businessPartnerId: string;
    firstName: string;
    lastName: string;
    position: string | null;
    department: string | null;
    email: string;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    mobile: string | null;
    mobileCountryPrefix: string | null;
    mobileSanitized: string | null;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalDeletePartnerContactByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeletePartnerContactByIdMutation = {
  businessPartnerPortalDeletePartnerContactById: {
    rowId: number;
    tenantId: string;
    businessPartnerId: string;
    firstName: string;
    lastName: string;
    position: string | null;
    department: string | null;
    email: string;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    mobile: string | null;
    mobileCountryPrefix: string | null;
    mobileSanitized: string | null;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalPartnerExtractionFieldFieldsFragment = {
  rowId: number;
  businessPartnerId: string;
  extractionFieldId: string;
  isRequired: boolean;
  context: string | null;
  admittedValues: Array<string> | null;
  createdAt: string | null;
  updatedAt: string | null;
  businessPartner: {
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    tinKeys: Array<string> | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null;
  extractionField: {
    id: string;
    rowId: number;
    scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
    code: string;
    origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
    context: string | null;
  } | null;
};

export type BusinessPartnerPortalPaginatePartnerExtractionFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePartnerExtractionFieldsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPartnerExtractionFieldsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPartnerExtractionFieldsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    businessPartnerId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindPartnerExtractionFieldByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerExtractionFieldByIdQuery = {
  object: {
    id: string;
    rowId: number;
    businessPartnerId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindPartnerExtractionFieldQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerExtractionFieldQuery = {
  object: {
    id: string;
    rowId: number;
    businessPartnerId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreatePartnerExtractionFieldMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreatePartnerExtractionFieldInput;
}>;

export type BusinessPartnerPortalCreatePartnerExtractionFieldMutation = {
  businessPartnerPortalCreatePartnerExtractionField: {
    rowId: number;
    businessPartnerId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePartnerExtractionFieldByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePartnerExtractionFieldByIdMutation = {
  businessPartnerPortalUpdatePartnerExtractionFieldById: {
    rowId: number;
    businessPartnerId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePartnerExtractionFieldsMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerExtractionFieldsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePartnerExtractionFieldsMutation = {
  businessPartnerPortalUpdatePartnerExtractionFields: Array<{
    rowId: number;
    businessPartnerId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalDeletePartnerExtractionFieldByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeletePartnerExtractionFieldByIdMutation = {
  businessPartnerPortalDeletePartnerExtractionFieldById: {
    rowId: number;
    businessPartnerId: string;
    extractionFieldId: string;
    isRequired: boolean;
    context: string | null;
    admittedValues: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      tinKeys: Array<string> | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    extractionField: {
      id: string;
      rowId: number;
      scope: Types.BusinessPartnerPortalExtractionFieldScopeEnum;
      code: string;
      origin: Types.BusinessPartnerPortalExtractionFieldOriginEnum;
      context: string | null;
    } | null;
  } | null;
};

export type BusinessPartnerPortalPartnerPaymentMethodFieldsFragment = {
  rowId: number;
  businessPartnerId: string;
  paymentMethodId: string;
  label: string | null;
  accountHolderName: string | null;
  bankName: string | null;
  currencyCode: string | null;
  expirationDate: string | null;
  isPrimary: boolean;
  isActive: boolean;
  notes: string | null;
  lastUsedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  businessPartner: {
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null;
  paymentMethod: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
  } | null;
};

export type BusinessPartnerPortalPaginatePartnerPaymentMethodsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePartnerPaymentMethodsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPartnerPaymentMethodsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPartnerPaymentMethodsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    businessPartnerId: string;
    paymentMethodId: string;
    label: string | null;
    accountHolderName: string | null;
    bankName: string | null;
    currencyCode: string | null;
    expirationDate: string | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    lastUsedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindPartnerPaymentMethodByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerPaymentMethodByIdQuery = {
  object: {
    id: string;
    rowId: number;
    businessPartnerId: string;
    paymentMethodId: string;
    label: string | null;
    accountHolderName: string | null;
    bankName: string | null;
    currencyCode: string | null;
    expirationDate: string | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    lastUsedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindPartnerPaymentMethodQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPartnerPaymentMethodQuery = {
  object: {
    id: string;
    rowId: number;
    businessPartnerId: string;
    paymentMethodId: string;
    label: string | null;
    accountHolderName: string | null;
    bankName: string | null;
    currencyCode: string | null;
    expirationDate: string | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    lastUsedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalCreatePartnerPaymentMethodMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreatePartnerPaymentMethodInput;
}>;

export type BusinessPartnerPortalCreatePartnerPaymentMethodMutation = {
  businessPartnerPortalCreatePartnerPaymentMethod: {
    rowId: number;
    businessPartnerId: string;
    paymentMethodId: string;
    label: string | null;
    accountHolderName: string | null;
    bankName: string | null;
    currencyCode: string | null;
    expirationDate: string | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    lastUsedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePartnerPaymentMethodByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePartnerPaymentMethodByIdMutation = {
  businessPartnerPortalUpdatePartnerPaymentMethodById: {
    rowId: number;
    businessPartnerId: string;
    paymentMethodId: string;
    label: string | null;
    accountHolderName: string | null;
    bankName: string | null;
    currencyCode: string | null;
    expirationDate: string | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    lastUsedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalDeletePartnerPaymentMethodByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeletePartnerPaymentMethodByIdMutation = {
  businessPartnerPortalDeletePartnerPaymentMethodById: {
    rowId: number;
    businessPartnerId: string;
    paymentMethodId: string;
    label: string | null;
    accountHolderName: string | null;
    bankName: string | null;
    currencyCode: string | null;
    expirationDate: string | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string | null;
    lastUsedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalPaymentMethodFieldsFragment = {
  rowId: number;
  externalId: string | null;
  code: string | null;
  name: string;
  description: string | null;
  type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
  direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
  isAccountNumberRequired: boolean;
  isRoutingInfoRequired: boolean;
  isRecurringSupported: boolean;
  sort: number | null;
  isActive: boolean;
  meta: any;
  createdAt: string | null;
  updatedAt: string | null;
};

export type BusinessPartnerPortalPaginatePaymentMethodsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePaymentMethodsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPaymentMethodsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPaymentMethodsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type BusinessPartnerPortalFindPaymentMethodByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPaymentMethodByIdQuery = {
  object: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalFindPaymentMethodQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPaymentMethodQuery = {
  object: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalCreatePaymentMethodMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalCreatePaymentMethodInput;
}>;

export type BusinessPartnerPortalCreatePaymentMethodMutation = {
  businessPartnerPortalCreatePaymentMethod: {
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePaymentMethodByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePaymentMethodByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePaymentMethodByIdMutation = {
  businessPartnerPortalUpdatePaymentMethodById: {
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalDeletePaymentMethodByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeletePaymentMethodByIdMutation = {
  businessPartnerPortalDeletePaymentMethodById: {
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type BusinessPartnerPortalPurchaseInvoiceHeaderFieldsFragment = {
  rowId: number;
  invoiceNumber: string;
  supplierInvoiceNumber: string | null;
  originalSupplierInvoiceNumber: string | null;
  externalId: string | null;
  businessPartnerId: string | null;
  legalEntityId: string | null;
  fiscalPositionId: string | null;
  supplierLegalName: string | null;
  supplierTin: string | null;
  supplierAddressLine1: string | null;
  supplierAddressLine2: string | null;
  supplierCity: string | null;
  supplierPostalCode: string | null;
  supplierProvince: string | null;
  supplierCountryCode: string | null;
  legalEntityLegalName: string | null;
  legalEntityTin: string | null;
  invoiceDate: string | null;
  registrationDate: string | null;
  receivedDate: string | null;
  dueDate: string | null;
  stateId: string;
  erpStatusId: string | null;
  issues: Array<string>;
  stepTwoDiscrepancies: any;
  subtotal: number;
  taxAmount: number;
  hasManualTaxAmounts: boolean;
  isDoubtResolved: boolean;
  totalAmount: number;
  paidAmount: number;
  currencyCode: string | null;
  paymentMethodLabel: string | null;
  paymentMethodId: string | null;
  paymentTermDays: number | null;
  notes: string | null;
  approvalNotes: string | null;
  extractedData: any;
  meta: any;
  createdAt: string | null;
  updatedAt: string | null;
  businessPartner: {
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null;
  legalEntity: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    sendWithUnmatchedTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
    isActive: boolean;
    meta: any;
  } | null;
  fiscalPosition: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
  } | null;
  state: {
    id: string;
    rowId: number;
    code: string;
    nameI18n: any;
    translatedLocales: Array<string> | null;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
    category: { id: string; code: string; label: string } | null;
  } | null;
  erpStatus: {
    id: string;
    rowId: number;
    code: string;
    nameI18n: any;
    translatedLocales: Array<string> | null;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
  } | null;
  paymentMethod: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string | null;
    name: string;
    description: string | null;
    type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
    direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
    meta: any;
  } | null;
  supplierDocument: {
    id: string;
    rowId: number;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
  } | null;
  customFieldValues: Array<{
    id: string;
    definitionId: string;
    valueText: string | null;
    valueNumber: number | null;
    valueDate: string | null;
    valueBoolean: boolean | null;
    valueOptionId: string | null;
    valueOptionIds: Array<string> | null;
  } | null> | null;
};

export type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPurchaseInvoiceHeadersQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPurchaseInvoiceHeadersQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQuery = {
  object: {
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
      tenant: { id: string; name: string } | null;
    } | null;
    stateHistories: Array<{
      id: string;
      rowId: number;
      isAutomatic: boolean;
      accountId: string | null;
      createdAt: string | null;
      account: { id: string; username: string; user: { id: string; name: string } | null } | null;
      fromState: {
        id: string;
        nameI18n: any;
        translatedLocales: Array<string> | null;
        color: string | null;
      } | null;
      toState: {
        id: string;
        code: string;
        nameI18n: any;
        translatedLocales: Array<string> | null;
        color: string | null;
      } | null;
    } | null> | null;
    traces: Array<{
      id: string;
      rowId: number;
      eventType: Types.BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
      accountId: string | null;
      detail: any;
      createdAt: string | null;
      account: { id: string; username: string; user: { id: string; name: string } | null } | null;
    } | null> | null;
    decisions: Array<{
      id: string;
      rowId: number;
      accountId: string | null;
      contentHash: string;
      stoppedAtRuleId: string | null;
      facts: any;
      rules: any;
      createdAt: string | null;
      account: { id: string; username: string; user: { id: string; name: string } | null } | null;
      entity: { id: string; entityType: string } | null;
    } | null> | null;
    positions: Array<{
      id: string;
      rowId: number;
      positionNumber: number;
      description: string;
      productCode: string | null;
      quantity: number;
      unitPrice: number;
      discountPercent: number;
      discountAmount: number;
      positionTotal: number;
      taxes: Array<{
        id: string;
        taxId: string | null;
        label: string | null;
        percentage: number | null;
        amount: number | null;
      } | null> | null;
      customFieldValues: Array<{
        id: string;
        definitionId: string;
        valueText: string | null;
        valueNumber: number | null;
        valueDate: string | null;
        valueBoolean: boolean | null;
        valueOptionId: string | null;
        valueOptionIds: Array<string> | null;
      } | null> | null;
    } | null> | null;
    taxBreakdowns: Array<{
      id: string;
      taxId: string | null;
      label: string | null;
      percentage: number | null;
      base: number | null;
      amount: number | null;
    } | null> | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalFindPurchaseInvoiceHeaderQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoiceHeaderQuery = {
  object: {
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutation = {
  businessPartnerPortalUpdatePurchaseInvoiceHeaderById: {
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutation = {
  businessPartnerPortalDeletePurchaseInvoiceHeaderById: {
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalTransitionPurchaseInvoiceHeaderMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput;
}>;

export type BusinessPartnerPortalTransitionPurchaseInvoiceHeaderMutation = {
  businessPartnerPortalTransitionPurchaseInvoiceHeader: {
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalReprocessPurchaseInvoiceHeaderMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput;
}>;

export type BusinessPartnerPortalReprocessPurchaseInvoiceHeaderMutation = {
  businessPartnerPortalReprocessPurchaseInvoiceHeader: {
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput;
}>;

export type BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderMutation = {
  businessPartnerPortalForceDuplicatePurchaseInvoiceHeader: {
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput;
}>;

export type BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderMutation = {
  businessPartnerPortalAcceptReviewPurchaseInvoiceHeader: {
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput;
}>;

export type BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderMutation = {
  businessPartnerPortalReleaseHoldPurchaseInvoiceHeader: {
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQueryVariables = Exact<{
  payload: Types.BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput;
}>;

export type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQuery = {
  businessPartnerPortalPreviewPurchaseInvoiceHeader: {
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    positions: Array<{
      id: string;
      positionTotal: number;
      discountPercent: number;
      discountAmount: number;
      taxes: Array<{
        id: string;
        taxId: string | null;
        label: string | null;
        percentage: number | null;
        amount: number;
      }>;
    }>;
    taxBreakdowns: Array<{
      key: string;
      taxId: string | null;
      label: string | null;
      percentage: number | null;
      base: number;
      amount: number;
    }>;
    unassignedReadTaxBreakdowns: Array<{
      label: string | null;
      percentage: number | null;
      base: number | null;
      amount: number | null;
    }>;
    warnings: Array<{
      code: Types.BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum;
      rowKind: string | null;
      rowId: string | null;
      detail: any;
    }>;
    supplierTin: {
      verdict: Types.BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictEnum;
      readTin: string | null;
      masterTin: string | null;
    };
    legalEntityTin: {
      verdict: Types.BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictEnum;
      readTin: string | null;
      masterTin: string | null;
    };
  };
};

export type BusinessPartnerPortalSavePurchaseInvoiceHeaderMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalSavePurchaseInvoiceHeaderInput;
}>;

export type BusinessPartnerPortalSavePurchaseInvoiceHeaderMutation = {
  businessPartnerPortalSavePurchaseInvoiceHeader: {
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    originalSupplierInvoiceNumber: string | null;
    externalId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    erpStatusId: string | null;
    issues: Array<string>;
    stepTwoDiscrepancies: any;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    isDoubtResolved: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    positions: Array<{
      id: string;
      rowId: number;
      positionNumber: number;
      description: string;
      productCode: string | null;
      quantity: number;
      unitPrice: number;
      discountPercent: number;
      discountAmount: number;
      positionTotal: number;
      taxes: Array<{
        id: string;
        taxId: string | null;
        label: string | null;
        percentage: number | null;
        amount: number | null;
      } | null> | null;
      customFieldValues: Array<{
        id: string;
        definitionId: string;
        valueText: string | null;
        valueNumber: number | null;
        valueDate: string | null;
        valueBoolean: boolean | null;
        valueOptionId: string | null;
        valueOptionIds: Array<string> | null;
      } | null> | null;
    } | null> | null;
    taxBreakdowns: Array<{
      id: string;
      taxId: string | null;
      label: string | null;
      percentage: number | null;
      base: number | null;
      amount: number | null;
    } | null> | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      sendWithUnmatchedTaxes: boolean;
      rowAmountTolerance: number;
      totalAmountTolerance: number;
      isActive: boolean;
      meta: any;
    } | null;
    fiscalPosition: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
      category: { id: string; code: string; label: string } | null;
    } | null;
    erpStatus: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
    paymentMethod: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string | null;
      name: string;
      description: string | null;
      type: Types.BusinessPartnerPortalPaymentMethodTypeEnum;
      direction: Types.BusinessPartnerPortalPaymentMethodDirectionEnum;
      isAccountNumberRequired: boolean;
      isRoutingInfoRequired: boolean;
      isRecurringSupported: boolean;
      sort: number | null;
      isActive: boolean;
      meta: any;
    } | null;
    supplierDocument: {
      id: string;
      rowId: number;
      receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
      documentNumber: string | null;
      documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
      status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
      file: any;
      fileHash: string | null;
      supplierInvoiceNumber: string | null;
      supplierInvoiceDate: string | null;
      supplierInvoiceAmount: number | null;
      currencyCode: string | null;
      externalDocumentId: string | null;
      externalCompanyCode: string | null;
      externalProcessingStatus: string | null;
      ocrData: any;
      sentForProcessingAt: string | null;
      processedAt: string | null;
      linkedAt: string | null;
      errorCode: string | null;
      errorMessage: string | null;
      retryCount: number;
      lastRetryAt: string | null;
      notes: string | null;
      supplierNotes: string | null;
      rejectionNotes: string | null;
      isArchived: boolean;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalPurchaseInvoicePositionTaxFieldsFragment = {
  rowId: number;
  purchaseInvoicePositionId: string;
  taxId: string | null;
  label: string | null;
  percentage: number | null;
  amount: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  purchaseInvoicePosition: {
    id: string;
    rowId: number;
    positionNumber: number;
    description: string;
    productCode: string | null;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    subtotal: number;
    positionTotal: number;
    expenseCategory: string | null;
    notes: string | null;
    meta: any;
  } | null;
  tax: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    isActive: boolean;
  } | null;
};

export type BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPurchaseInvoicePositionTaxesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPurchaseInvoicePositionTaxesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    purchaseInvoicePositionId: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    amount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoicePosition: {
      id: string;
      rowId: number;
      positionNumber: number;
      description: string;
      productCode: string | null;
      quantity: number;
      unitPrice: number;
      discountPercent: number;
      subtotal: number;
      positionTotal: number;
      expenseCategory: string | null;
      notes: string | null;
      meta: any;
    } | null;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoicePositionId: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    amount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoicePosition: {
      id: string;
      rowId: number;
      positionNumber: number;
      description: string;
      productCode: string | null;
      quantity: number;
      unitPrice: number;
      discountPercent: number;
      subtotal: number;
      positionTotal: number;
      expenseCategory: string | null;
      notes: string | null;
      meta: any;
    } | null;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindPurchaseInvoicePositionTaxQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoicePositionTaxQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoicePositionId: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    amount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoicePosition: {
      id: string;
      rowId: number;
      positionNumber: number;
      description: string;
      productCode: string | null;
      quantity: number;
      unitPrice: number;
      discountPercent: number;
      subtotal: number;
      positionTotal: number;
      expenseCategory: string | null;
      notes: string | null;
      meta: any;
    } | null;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalPurchaseInvoicePositionFieldsFragment = {
  rowId: number;
  purchaseInvoiceHeaderId: string;
  positionNumber: number;
  description: string;
  productCode: string | null;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  subtotal: number;
  positionTotal: number;
  expenseCategory: string | null;
  notes: string | null;
  meta: any;
  createdAt: string | null;
  updatedAt: string | null;
  purchaseInvoiceHeader: {
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    externalId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
  } | null;
  customFieldValues: Array<{
    id: string;
    definitionId: string;
    valueText: string | null;
    valueNumber: number | null;
    valueDate: string | null;
    valueBoolean: boolean | null;
    valueOptionId: string | null;
    valueOptionIds: Array<string> | null;
  } | null> | null;
};

export type BusinessPartnerPortalPaginatePurchaseInvoicePositionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePurchaseInvoicePositionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPurchaseInvoicePositionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPurchaseInvoicePositionsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    positionNumber: number;
    description: string;
    productCode: string | null;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    discountAmount: number;
    subtotal: number;
    positionTotal: number;
    expenseCategory: string | null;
    notes: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      hasManualTaxAmounts: boolean;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      extractedData: any;
      meta: any;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type BusinessPartnerPortalFindPurchaseInvoicePositionByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoicePositionByIdQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    positionNumber: number;
    description: string;
    productCode: string | null;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    discountAmount: number;
    subtotal: number;
    positionTotal: number;
    expenseCategory: string | null;
    notes: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      hasManualTaxAmounts: boolean;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      extractedData: any;
      meta: any;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalFindPurchaseInvoicePositionQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoicePositionQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    positionNumber: number;
    description: string;
    productCode: string | null;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    discountAmount: number;
    subtotal: number;
    positionTotal: number;
    expenseCategory: string | null;
    notes: string | null;
    meta: any;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      hasManualTaxAmounts: boolean;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      extractedData: any;
      meta: any;
    } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldsFragment = {
  rowId: number;
  purchaseInvoiceHeaderId: string;
  taxId: string | null;
  label: string | null;
  percentage: number | null;
  base: number | null;
  amount: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  purchaseInvoiceHeader: {
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    externalId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    subtotal: number;
    taxAmount: number;
    hasManualTaxAmounts: boolean;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    extractedData: any;
    meta: any;
  } | null;
  tax: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    isActive: boolean;
  } | null;
};

export type BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    base: number | null;
    amount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      hasManualTaxAmounts: boolean;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      extractedData: any;
      meta: any;
    } | null;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    base: number | null;
    amount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      hasManualTaxAmounts: boolean;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      extractedData: any;
      meta: any;
    } | null;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    base: number | null;
    amount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      hasManualTaxAmounts: boolean;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      extractedData: any;
      meta: any;
    } | null;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
  } | null;
};

export type BusinessPartnerPortalPurchaseInvoiceTraceFieldsFragment = {
  rowId: number;
  purchaseInvoiceHeaderId: string;
  eventType: Types.BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
  accountId: string | null;
  detail: any;
  createdAt: string | null;
  updatedAt: string | null;
  purchaseInvoiceHeader: {
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    externalId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    meta: any;
  } | null;
};

export type BusinessPartnerPortalPaginatePurchaseInvoiceTracesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginatePurchaseInvoiceTracesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetPurchaseInvoiceTracesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetPurchaseInvoiceTracesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    eventType: Types.BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
    accountId: string | null;
    detail: any;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindPurchaseInvoiceTraceByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoiceTraceByIdQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    eventType: Types.BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
    accountId: string | null;
    detail: any;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindPurchaseInvoiceTraceQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindPurchaseInvoiceTraceQuery = {
  object: {
    id: string;
    rowId: number;
    purchaseInvoiceHeaderId: string;
    eventType: Types.BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
    accountId: string | null;
    detail: any;
    createdAt: string | null;
    updatedAt: string | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalSupplierDocumentFieldsFragment = {
  rowId: number;
  tenantId: string | null;
  businessPartnerId: string | null;
  legalEntityId: string | null;
  receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
  documentNumber: string | null;
  documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
  status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
  classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
  file: any;
  fileHash: string | null;
  supplierInvoiceNumber: string | null;
  supplierInvoiceDate: string | null;
  supplierInvoiceAmount: number | null;
  currencyCode: string | null;
  externalDocumentId: string | null;
  externalCompanyCode: string | null;
  externalProcessingStatus: string | null;
  purchaseInvoiceHeaderId: string | null;
  ocrData: any;
  sentForProcessingAt: string | null;
  processedAt: string | null;
  linkedAt: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  retryCount: number;
  lastRetryAt: string | null;
  notes: string | null;
  supplierNotes: string | null;
  rejectionNotes: string | null;
  isArchived: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  tenant: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
  } | null;
  businessPartner: {
    id: string;
    rowId: number;
    externalId: string | null;
    type: Array<string>;
    tin: string | null;
    email: string | null;
    website: string | null;
    phone: string | null;
    phoneCountryPrefix: string | null;
    phoneSanitized: string | null;
    meta: any;
  } | null;
  legalEntity: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    legalName: string | null;
    tin: string;
    registrationNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    isActive: boolean;
    meta: any;
  } | null;
  purchaseInvoiceHeader: {
    id: string;
    rowId: number;
    invoiceNumber: string;
    supplierInvoiceNumber: string | null;
    externalId: string | null;
    supplierLegalName: string | null;
    supplierTin: string | null;
    supplierAddressLine1: string | null;
    supplierAddressLine2: string | null;
    supplierCity: string | null;
    supplierPostalCode: string | null;
    supplierProvince: string | null;
    supplierCountryCode: string | null;
    legalEntityLegalName: string | null;
    legalEntityTin: string | null;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    stateId: string;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    paidAmount: number;
    currencyCode: string | null;
    paymentMethodLabel: string | null;
    paymentTermDays: number | null;
    notes: string | null;
    approvalNotes: string | null;
    meta: any;
  } | null;
};

export type BusinessPartnerPortalPaginateSupplierDocumentsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateSupplierDocumentsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type BusinessPartnerPortalGetSupplierDocumentsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalGetSupplierDocumentsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    purchaseInvoiceHeaderId: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null>;
};

export type BusinessPartnerPortalFindSupplierDocumentByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindSupplierDocumentByIdQuery = {
  object: {
    id: string;
    rowId: number;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    purchaseInvoiceHeaderId: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalFindSupplierDocumentQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindSupplierDocumentQuery = {
  object: {
    id: string;
    rowId: number;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    purchaseInvoiceHeaderId: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalDeleteSupplierDocumentByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalDeleteSupplierDocumentByIdMutation = {
  businessPartnerPortalDeleteSupplierDocumentById: {
    rowId: number;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    purchaseInvoiceHeaderId: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalPaginateSupplierDocumentTenantQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalPaginateSupplierDocumentTenantQuery = {
  businessPartnerPortalPaginateSupplierDocumentTenant: {
    total: number;
    count: number;
    rows: Array<any>;
  };
};

export type BusinessPartnerPortalFindByIdSupplierDocumentTenantQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalFindByIdSupplierDocumentTenantQuery = {
  businessPartnerPortalFindByIdSupplierDocumentTenant: {
    rowId: number;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    purchaseInvoiceHeaderId: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput;
}>;

export type BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutation = {
  businessPartnerPortalUploadFilesSupplierDocumentTenant: {
    rowId: number;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    purchaseInvoiceHeaderId: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalUploadFilesSupplierDocumentMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUploadFilesSupplierDocumentInput;
}>;

export type BusinessPartnerPortalUploadFilesSupplierDocumentMutation = {
  businessPartnerPortalUploadFilesSupplierDocument: {
    rowId: number;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: Types.BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
    documentNumber: string | null;
    documentType: Types.BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
    status: Types.BusinessPartnerPortalSupplierDocumentStatusEnum;
    classification: Types.BusinessPartnerPortalSupplierDocumentClassificationEnum | null;
    file: any;
    fileHash: string | null;
    supplierInvoiceNumber: string | null;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string | null;
    externalDocumentId: string | null;
    externalCompanyCode: string | null;
    externalProcessingStatus: string | null;
    purchaseInvoiceHeaderId: string | null;
    ocrData: any;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    lastRetryAt: string | null;
    notes: string | null;
    supplierNotes: string | null;
    rejectionNotes: string | null;
    isArchived: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    tenant: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
    } | null;
    businessPartner: {
      id: string;
      rowId: number;
      externalId: string | null;
      type: Array<string>;
      tin: string | null;
      email: string | null;
      website: string | null;
      phone: string | null;
      phoneCountryPrefix: string | null;
      phoneSanitized: string | null;
      meta: any;
    } | null;
    legalEntity: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      legalName: string | null;
      tin: string;
      registrationNumber: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      isActive: boolean;
      meta: any;
    } | null;
    purchaseInvoiceHeader: {
      id: string;
      rowId: number;
      invoiceNumber: string;
      supplierInvoiceNumber: string | null;
      externalId: string | null;
      supplierLegalName: string | null;
      supplierTin: string | null;
      supplierAddressLine1: string | null;
      supplierAddressLine2: string | null;
      supplierCity: string | null;
      supplierPostalCode: string | null;
      supplierProvince: string | null;
      supplierCountryCode: string | null;
      legalEntityLegalName: string | null;
      legalEntityTin: string | null;
      invoiceDate: string | null;
      registrationDate: string | null;
      receivedDate: string | null;
      dueDate: string | null;
      stateId: string;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      paidAmount: number;
      currencyCode: string | null;
      paymentMethodLabel: string | null;
      paymentTermDays: number | null;
      notes: string | null;
      approvalNotes: string | null;
      meta: any;
    } | null;
  } | null;
};

export type BusinessPartnerPortalRejectSupplierDocumentMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalRejectSupplierDocumentMutation = {
  businessPartnerPortalRejectSupplierDocument: boolean;
};

export type BusinessPartnerPortalValidateSupplierDocumentMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalValidateSupplierDocumentMutation = {
  businessPartnerPortalValidateSupplierDocument: boolean;
};

export type BusinessPartnerPortalRecoverSupplierDocumentMutationVariables = Exact<{
  payload: Types.BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type BusinessPartnerPortalRecoverSupplierDocumentMutation = {
  businessPartnerPortalRecoverSupplierDocument: boolean;
};

export type CommonAdministrativeAreaLevel1FieldsFragment = {
  rowId: number;
  countryId: string;
  code: string;
  externalId: string | null;
  name: string;
  slug: string;
  latitude: number | null;
  longitude: number | null;
  zoom: number | null;
  mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
  createdAt: string | null;
  updatedAt: string | null;
  country: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
  } | null;
};

export type CommonPaginateAdministrativeAreasLevel1QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonPaginateAdministrativeAreasLevel1Query = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type CommonGetAdministrativeAreasLevel1QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonGetAdministrativeAreasLevel1Query = {
  objects: Array<{
    id: string;
    rowId: number;
    countryId: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
  } | null>;
};

export type CommonFindAdministrativeAreaLevel1ByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindAdministrativeAreaLevel1ByIdQuery = {
  object: {
    id: string;
    rowId: number;
    countryId: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
  } | null;
};

export type CommonFindAdministrativeAreaLevel1QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindAdministrativeAreaLevel1Query = {
  object: {
    id: string;
    rowId: number;
    countryId: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
  } | null;
};

export type CommonCreateAdministrativeAreaLevel1MutationVariables = Exact<{
  payload: Types.CommonCreateAdministrativeAreaLevel1Input;
}>;

export type CommonCreateAdministrativeAreaLevel1Mutation = {
  commonCreateAdministrativeAreaLevel1: {
    rowId: number;
    countryId: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
  } | null;
};

export type CommonCreateAdministrativeAreasLevel1MutationVariables = Exact<{
  payload:
    | Array<Types.CommonCreateAdministrativeAreaLevel1Input | null | undefined>
    | Types.CommonCreateAdministrativeAreaLevel1Input;
}>;

export type CommonCreateAdministrativeAreasLevel1Mutation = {
  commonCreateAdministrativeAreasLevel1: boolean;
};

export type CommonUpdateAdministrativeAreaLevel1ByIdMutationVariables = Exact<{
  payload: Types.CommonUpdateAdministrativeAreaLevel1ByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonUpdateAdministrativeAreaLevel1ByIdMutation = {
  commonUpdateAdministrativeAreaLevel1ById: {
    rowId: number;
    countryId: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
  } | null;
};

export type CommonDeleteAdministrativeAreaLevel1ByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonDeleteAdministrativeAreaLevel1ByIdMutation = {
  commonDeleteAdministrativeAreaLevel1ById: {
    rowId: number;
    countryId: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
  } | null;
};

export type CommonAdministrativeAreaLevel2FieldsFragment = {
  rowId: number;
  countryId: string;
  administrativeAreaLevel1Id: string;
  code: string;
  externalId: string | null;
  name: string;
  slug: string;
  latitude: number | null;
  longitude: number | null;
  zoom: number | null;
  mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
  createdAt: string | null;
  updatedAt: string | null;
  country: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
  } | null;
  administrativeAreaLevel1: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
  } | null;
};

export type CommonPaginateAdministrativeAreasLevel2QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonPaginateAdministrativeAreasLevel2Query = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type CommonGetAdministrativeAreasLevel2QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonGetAdministrativeAreasLevel2Query = {
  objects: Array<{
    id: string;
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
  } | null>;
};

export type CommonFindAdministrativeAreaLevel2ByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindAdministrativeAreaLevel2ByIdQuery = {
  object: {
    id: string;
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonFindAdministrativeAreaLevel2QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindAdministrativeAreaLevel2Query = {
  object: {
    id: string;
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonCreateAdministrativeAreaLevel2MutationVariables = Exact<{
  payload: Types.CommonCreateAdministrativeAreaLevel2Input;
}>;

export type CommonCreateAdministrativeAreaLevel2Mutation = {
  commonCreateAdministrativeAreaLevel2: {
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonCreateAdministrativeAreasLevel2MutationVariables = Exact<{
  payload:
    | Array<Types.CommonCreateAdministrativeAreaLevel2Input | null | undefined>
    | Types.CommonCreateAdministrativeAreaLevel2Input;
}>;

export type CommonCreateAdministrativeAreasLevel2Mutation = {
  commonCreateAdministrativeAreasLevel2: boolean;
};

export type CommonUpdateAdministrativeAreaLevel2ByIdMutationVariables = Exact<{
  payload: Types.CommonUpdateAdministrativeAreaLevel2ByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonUpdateAdministrativeAreaLevel2ByIdMutation = {
  commonUpdateAdministrativeAreaLevel2ById: {
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonDeleteAdministrativeAreaLevel2ByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonDeleteAdministrativeAreaLevel2ByIdMutation = {
  commonDeleteAdministrativeAreaLevel2ById: {
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonAdministrativeAreaLevel3FieldsFragment = {
  rowId: number;
  countryId: string;
  administrativeAreaLevel1Id: string;
  administrativeAreaLevel2Id: string;
  code: string;
  externalId: string | null;
  name: string;
  slug: string;
  latitude: number | null;
  longitude: number | null;
  zoom: number | null;
  mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
  createdAt: string | null;
  updatedAt: string | null;
  country: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
  } | null;
  administrativeAreaLevel1: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
  } | null;
  administrativeAreaLevel2: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
  } | null;
};

export type CommonPaginateAdministrativeAreasLevel3QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonPaginateAdministrativeAreasLevel3Query = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type CommonGetAdministrativeAreasLevel3QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonGetAdministrativeAreasLevel3Query = {
  objects: Array<{
    id: string;
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    administrativeAreaLevel2Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
  } | null>;
};

export type CommonFindAdministrativeAreaLevel3ByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindAdministrativeAreaLevel3ByIdQuery = {
  object: {
    id: string;
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    administrativeAreaLevel2Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonFindAdministrativeAreaLevel3QueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindAdministrativeAreaLevel3Query = {
  object: {
    id: string;
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    administrativeAreaLevel2Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonCreateAdministrativeAreaLevel3MutationVariables = Exact<{
  payload: Types.CommonCreateAdministrativeAreaLevel3Input;
}>;

export type CommonCreateAdministrativeAreaLevel3Mutation = {
  commonCreateAdministrativeAreaLevel3: {
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    administrativeAreaLevel2Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonCreateAdministrativeAreasLevel3MutationVariables = Exact<{
  payload:
    | Array<Types.CommonCreateAdministrativeAreaLevel3Input | null | undefined>
    | Types.CommonCreateAdministrativeAreaLevel3Input;
}>;

export type CommonCreateAdministrativeAreasLevel3Mutation = {
  commonCreateAdministrativeAreasLevel3: boolean;
};

export type CommonUpdateAdministrativeAreaLevel3ByIdMutationVariables = Exact<{
  payload: Types.CommonUpdateAdministrativeAreaLevel3ByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonUpdateAdministrativeAreaLevel3ByIdMutation = {
  commonUpdateAdministrativeAreaLevel3ById: {
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    administrativeAreaLevel2Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonDeleteAdministrativeAreaLevel3ByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonDeleteAdministrativeAreaLevel3ByIdMutation = {
  commonDeleteAdministrativeAreaLevel3ById: {
    rowId: number;
    countryId: string;
    administrativeAreaLevel1Id: string;
    administrativeAreaLevel2Id: string;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel3MapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    administrativeAreaLevel2: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel2MapTypeEnum | null;
    } | null;
  } | null;
};

export type CommonCountryFieldsFragment = {
  rowId: number;
  iso3166Alpha2: string;
  iso3166Alpha3: string;
  iso3166Numeric: string;
  externalId: string | null;
  prefix: string | null;
  image: string | null;
  sort: number | null;
  administrativeAreas: any;
  latitude: number | null;
  longitude: number | null;
  zoom: number | null;
  mapType: Types.CommonCountryMapTypeEnum | null;
  createdAt: string | null;
  updatedAt: string | null;
  name: string | null;
  slug: string | null;
  administrativeAreaLevel1: string | null;
  administrativeAreaLevel2: string | null;
  administrativeAreaLevel3: string | null;
  translatedLocales: Array<string> | null;
};

export type CommonPaginateCountriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonPaginateCountriesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type CommonGetCountriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonGetCountriesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null>;
};

export type CommonFindCountryByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindCountryByIdQuery = {
  object: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type CommonFindCountryQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindCountryQuery = {
  object: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type CommonCreateCountryMutationVariables = Exact<{
  payload: Types.CommonCreateCountryInput;
}>;

export type CommonCreateCountryMutation = {
  commonCreateCountry: {
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type CommonCreateCountriesMutationVariables = Exact<{
  payload:
    Array<Types.CommonCreateCountryInput | null | undefined> | Types.CommonCreateCountryInput;
}>;

export type CommonCreateCountriesMutation = { commonCreateCountries: boolean };

export type CommonUpdateCountryByIdMutationVariables = Exact<{
  payload: Types.CommonUpdateCountryByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonUpdateCountryByIdMutation = {
  commonUpdateCountryById: {
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type CommonUpdateCountriesMutationVariables = Exact<{
  payload: Types.CommonUpdateCountriesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonUpdateCountriesMutation = {
  commonUpdateCountries: Array<{
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null>;
};

export type CommonDeleteCountryByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonDeleteCountryByIdMutation = {
  commonDeleteCountryById: {
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type CommonDeleteCountriesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonDeleteCountriesMutation = {
  commonDeleteCountries: Array<{
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
    translatedLocales: Array<string> | null;
  } | null>;
};

export type CommonLangFieldsFragment = {
  rowId: number;
  name: string;
  image: string | null;
  iso6392: string;
  iso6393: string;
  ietf: string;
  externalId: string | null;
  dir: Types.CommonLangDirEnum;
  sort: number | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CommonPaginateLangsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonPaginateLangsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type CommonGetLangsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonGetLangsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CommonLangDirEnum;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type CommonFindLangByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindLangByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CommonLangDirEnum;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type CommonFindLangQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonFindLangQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CommonLangDirEnum;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type CommonCreateLangMutationVariables = Exact<{
  payload: Types.CommonCreateLangInput;
}>;

export type CommonCreateLangMutation = {
  commonCreateLang: {
    rowId: number;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CommonLangDirEnum;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type CommonCreateLangsMutationVariables = Exact<{
  payload: Array<Types.CommonCreateLangInput | null | undefined> | Types.CommonCreateLangInput;
}>;

export type CommonCreateLangsMutation = { commonCreateLangs: boolean };

export type CommonUpdateLangByIdMutationVariables = Exact<{
  payload: Types.CommonUpdateLangByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonUpdateLangByIdMutation = {
  commonUpdateLangById: {
    rowId: number;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CommonLangDirEnum;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type CommonDeleteLangByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type CommonDeleteLangByIdMutation = {
  commonDeleteLangById: {
    rowId: number;
    name: string;
    image: string | null;
    iso6392: string;
    iso6393: string;
    ietf: string;
    externalId: string | null;
    dir: Types.CommonLangDirEnum;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type DashboardMyLayoutQueryVariables = Exact<{ [key: string]: never }>;

export type DashboardMyLayoutQuery = {
  object: {
    id: string;
    accountId: string | null;
    roleId: string | null;
    name: string | null;
    items: Array<{
      id: string;
      layoutId: string;
      widgetId: string;
      x: number;
      y: number;
      cols: number;
      rows: number;
      sort: number | null;
      config: any;
    } | null> | null;
  } | null;
};

export type DashboardSaveMyLayoutMutationVariables = Exact<{
  payload: Types.DashboardSaveMyLayoutInput;
}>;

export type DashboardSaveMyLayoutMutation = { saved: boolean };

export type FiscalPositionFieldsFragment = {
  rowId: number;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type FiscalPaginatePositionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalPaginatePositionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FiscalGetPositionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalGetPositionsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FiscalFindPositionByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindPositionByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalFindPositionQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindPositionQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalCreatePositionMutationVariables = Exact<{
  payload: Types.FiscalCreatePositionInput;
}>;

export type FiscalCreatePositionMutation = {
  fiscalCreatePosition: {
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalUpdatePositionByIdMutationVariables = Exact<{
  payload: Types.FiscalUpdatePositionByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdatePositionByIdMutation = {
  fiscalUpdatePositionById: {
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalUpdatePositionsMutationVariables = Exact<{
  payload: Types.FiscalUpdatePositionsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdatePositionsMutation = {
  fiscalUpdatePositions: Array<{
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FiscalDeletePositionByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeletePositionByIdMutation = {
  fiscalDeletePositionById: {
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalDeletePositionsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeletePositionsMutation = {
  fiscalDeletePositions: Array<{
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FiscalTaxGroupFieldsFragment = {
  rowId: number;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type FiscalPaginateTaxGroupsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalPaginateTaxGroupsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FiscalGetTaxGroupsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalGetTaxGroupsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FiscalFindTaxGroupByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindTaxGroupByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalFindTaxGroupQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindTaxGroupQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalCreateTaxGroupMutationVariables = Exact<{
  payload: Types.FiscalCreateTaxGroupInput;
}>;

export type FiscalCreateTaxGroupMutation = {
  fiscalCreateTaxGroup: {
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalUpdateTaxGroupByIdMutationVariables = Exact<{
  payload: Types.FiscalUpdateTaxGroupByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdateTaxGroupByIdMutation = {
  fiscalUpdateTaxGroupById: {
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalUpdateTaxGroupsMutationVariables = Exact<{
  payload: Types.FiscalUpdateTaxGroupsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdateTaxGroupsMutation = {
  fiscalUpdateTaxGroups: Array<{
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FiscalDeleteTaxGroupByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeleteTaxGroupByIdMutation = {
  fiscalDeleteTaxGroupById: {
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FiscalDeleteTaxGroupsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeleteTaxGroupsMutation = {
  fiscalDeleteTaxGroups: Array<{
    rowId: number;
    code: string;
    name: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FiscalTaxPositionFieldsFragment = {
  tax: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    isActive: boolean;
  } | null;
  position: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
  } | null;
};

export type FiscalPaginateTaxesPositionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalPaginateTaxesPositionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FiscalGetTaxesPositionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalGetTaxesPositionsQuery = {
  objects: Array<{
    taxId: string;
    positionId: string;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null>;
};

export type FiscalFindTaxPositionByIdQueryVariables = Exact<{
  taxId?: string | number | null | undefined;
  positionId?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindTaxPositionByIdQuery = {
  object: {
    taxId: string;
    positionId: string;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type FiscalFindTaxPositionQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindTaxPositionQuery = {
  object: {
    taxId: string;
    positionId: string;
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type FiscalCreateTaxPositionMutationVariables = Exact<{
  payload: Types.FiscalCreateTaxPositionInput;
}>;

export type FiscalCreateTaxPositionMutation = {
  fiscalCreateTaxPosition: {
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type FiscalCreateTaxesPositionsMutationVariables = Exact<{
  payload:
    | Array<Types.FiscalCreateTaxPositionInput | null | undefined>
    | Types.FiscalCreateTaxPositionInput;
}>;

export type FiscalCreateTaxesPositionsMutation = { fiscalCreateTaxesPositions: boolean };

export type FiscalUpdateTaxPositionByIdMutationVariables = Exact<{
  payload: Types.FiscalUpdateTaxPositionByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdateTaxPositionByIdMutation = {
  fiscalUpdateTaxPositionById: {
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type FiscalUpdateTaxesPositionsMutationVariables = Exact<{
  payload: Types.FiscalUpdateTaxesPositionsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdateTaxesPositionsMutation = {
  fiscalUpdateTaxesPositions: Array<{
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null>;
};

export type FiscalDeleteTaxPositionByIdMutationVariables = Exact<{
  taxId: string | number;
  positionId: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeleteTaxPositionByIdMutation = {
  fiscalDeleteTaxPositionById: {
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type FiscalDeleteTaxesPositionsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeleteTaxesPositionsMutation = {
  fiscalDeleteTaxesPositions: Array<{
    tax: {
      id: string;
      rowId: number;
      externalId: string | null;
      code: string;
      name: string;
      percentage: number;
      category: Types.FiscalTaxCategoryEnum;
      scope: Types.FiscalTaxScopeEnum;
      isActive: boolean;
    } | null;
    position: {
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null;
  } | null>;
};

export type FiscalTaxFieldsFragment = {
  rowId: number;
  externalId: string | null;
  code: string;
  name: string;
  percentage: number;
  taxGroupId: string;
  category: Types.FiscalTaxCategoryEnum;
  scope: Types.FiscalTaxScopeEnum;
  countryId: string;
  administrativeAreaLevel1Id: string | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
  country: {
    id: string;
    rowId: number;
    iso3166Alpha2: string;
    iso3166Alpha3: string;
    iso3166Numeric: string;
    externalId: string | null;
    prefix: string | null;
    image: string | null;
    sort: number | null;
    administrativeAreas: any;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonCountryMapTypeEnum | null;
    name: string | null;
    slug: string | null;
    administrativeAreaLevel1: string | null;
    administrativeAreaLevel2: string | null;
    administrativeAreaLevel3: string | null;
  } | null;
  administrativeAreaLevel1: {
    id: string;
    rowId: number;
    code: string;
    externalId: string | null;
    name: string;
    slug: string;
    latitude: number | null;
    longitude: number | null;
    zoom: number | null;
    mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
  } | null;
  positions: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
  } | null> | null;
};

export type FiscalPaginateTaxesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalPaginateTaxesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FiscalGetTaxesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalGetTaxesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null>;
};

export type FiscalFindTaxByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindTaxByIdQuery = {
  object: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type FiscalFindTaxQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalFindTaxQuery = {
  object: {
    id: string;
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type FiscalCreateTaxMutationVariables = Exact<{
  payload: Types.FiscalCreateTaxInput;
}>;

export type FiscalCreateTaxMutation = {
  fiscalCreateTax: {
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type FiscalUpdateTaxByIdMutationVariables = Exact<{
  payload: Types.FiscalUpdateTaxByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdateTaxByIdMutation = {
  fiscalUpdateTaxById: {
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type FiscalUpdateTaxesMutationVariables = Exact<{
  payload: Types.FiscalUpdateTaxesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalUpdateTaxesMutation = {
  fiscalUpdateTaxes: Array<{
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null>;
};

export type FiscalDeleteTaxByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeleteTaxByIdMutation = {
  fiscalDeleteTaxById: {
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type FiscalDeleteTaxesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FiscalDeleteTaxesMutation = {
  fiscalDeleteTaxes: Array<{
    rowId: number;
    externalId: string | null;
    code: string;
    name: string;
    percentage: number;
    taxGroupId: string;
    category: Types.FiscalTaxCategoryEnum;
    scope: Types.FiscalTaxScopeEnum;
    countryId: string;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    taxGroup: { id: string; rowId: number; code: string; name: string; isActive: boolean } | null;
    country: {
      id: string;
      rowId: number;
      iso3166Alpha2: string;
      iso3166Alpha3: string;
      iso3166Numeric: string;
      externalId: string | null;
      prefix: string | null;
      image: string | null;
      sort: number | null;
      administrativeAreas: any;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonCountryMapTypeEnum | null;
      name: string | null;
      slug: string | null;
      administrativeAreaLevel1: string | null;
      administrativeAreaLevel2: string | null;
      administrativeAreaLevel3: string | null;
    } | null;
    administrativeAreaLevel1: {
      id: string;
      rowId: number;
      code: string;
      externalId: string | null;
      name: string;
      slug: string;
      latitude: number | null;
      longitude: number | null;
      zoom: number | null;
      mapType: Types.CommonAdministrativeAreaLevel1MapTypeEnum | null;
    } | null;
    positions: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      description: string | null;
      isActive: boolean;
    } | null> | null;
  } | null>;
};

export type FixtureCustomFieldChildFieldsFragment = {
  rowId: number;
  parentId: string;
  code: string;
  name: string;
  createdAt: string | null;
  updatedAt: string | null;
  parent: { id: string; rowId: number; code: string; name: string | null } | null;
  customFieldValues: Array<{
    id: string;
    definitionId: string;
    valueText: string | null;
    valueNumber: number | null;
    valueDate: string | null;
    valueBoolean: boolean | null;
    valueOptionId: string | null;
    valueOptionIds: Array<string> | null;
  } | null> | null;
};

export type FixturePaginateCustomFieldChildrenQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixturePaginateCustomFieldChildrenQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FixtureGetCustomFieldChildrenQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetCustomFieldChildrenQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type FixtureFindCustomFieldChildByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindCustomFieldChildByIdQuery = {
  object: {
    id: string;
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureFindCustomFieldChildQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindCustomFieldChildQuery = {
  object: {
    id: string;
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureCreateCustomFieldChildMutationVariables = Exact<{
  payload: Types.FixtureCreateCustomFieldChildInput;
}>;

export type FixtureCreateCustomFieldChildMutation = {
  fixtureCreateCustomFieldChild: {
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureCreateCustomFieldChildrenMutationVariables = Exact<{
  payload:
    | Array<Types.FixtureCreateCustomFieldChildInput | null | undefined>
    | Types.FixtureCreateCustomFieldChildInput;
}>;

export type FixtureCreateCustomFieldChildrenMutation = {
  fixtureCreateCustomFieldChildren: boolean;
};

export type FixtureUpdateCustomFieldChildByIdMutationVariables = Exact<{
  payload: Types.FixtureUpdateCustomFieldChildByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateCustomFieldChildByIdMutation = {
  fixtureUpdateCustomFieldChildById: {
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureUpdateCustomFieldChildrenMutationVariables = Exact<{
  payload: Types.FixtureUpdateCustomFieldChildrenInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateCustomFieldChildrenMutation = {
  fixtureUpdateCustomFieldChildren: Array<{
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type FixtureDeleteCustomFieldChildByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteCustomFieldChildByIdMutation = {
  fixtureDeleteCustomFieldChildById: {
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureDeleteCustomFieldChildrenMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteCustomFieldChildrenMutation = {
  fixtureDeleteCustomFieldChildren: Array<{
    rowId: number;
    parentId: string;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
    parent: { id: string; rowId: number; code: string; name: string | null } | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type FixtureCustomFieldParentFieldsFragment = {
  rowId: number;
  code: string;
  name: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  translatedLocales: Array<string> | null;
  customFieldValues: Array<{
    id: string;
    definitionId: string;
    valueText: string | null;
    valueNumber: number | null;
    valueDate: string | null;
    valueBoolean: boolean | null;
    valueOptionId: string | null;
    valueOptionIds: Array<string> | null;
  } | null> | null;
};

export type FixturePaginateCustomFieldParentsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixturePaginateCustomFieldParentsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FixtureGetCustomFieldParentsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetCustomFieldParentsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type FixtureFindCustomFieldParentByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindCustomFieldParentByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureFindCustomFieldParentQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindCustomFieldParentQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureCreateCustomFieldParentMutationVariables = Exact<{
  payload: Types.FixtureCreateCustomFieldParentInput;
}>;

export type FixtureCreateCustomFieldParentMutation = {
  fixtureCreateCustomFieldParent: {
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureCreateCustomFieldParentsMutationVariables = Exact<{
  payload:
    | Array<Types.FixtureCreateCustomFieldParentInput | null | undefined>
    | Types.FixtureCreateCustomFieldParentInput;
}>;

export type FixtureCreateCustomFieldParentsMutation = { fixtureCreateCustomFieldParents: boolean };

export type FixtureUpdateCustomFieldParentByIdMutationVariables = Exact<{
  payload: Types.FixtureUpdateCustomFieldParentByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateCustomFieldParentByIdMutation = {
  fixtureUpdateCustomFieldParentById: {
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureUpdateCustomFieldParentsMutationVariables = Exact<{
  payload: Types.FixtureUpdateCustomFieldParentsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateCustomFieldParentsMutation = {
  fixtureUpdateCustomFieldParents: Array<{
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type FixtureDeleteCustomFieldParentByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteCustomFieldParentByIdMutation = {
  fixtureDeleteCustomFieldParentById: {
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null;
};

export type FixtureDeleteCustomFieldParentsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteCustomFieldParentsMutation = {
  fixtureDeleteCustomFieldParents: Array<{
    rowId: number;
    code: string;
    name: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    customFieldValues: Array<{
      id: string;
      definitionId: string;
      valueText: string | null;
      valueNumber: number | null;
      valueDate: string | null;
      valueBoolean: boolean | null;
      valueOptionId: string | null;
      valueOptionIds: Array<string> | null;
    } | null> | null;
  } | null>;
};

export type FixtureLargeCatalogItemFieldsFragment = {
  rowId: number;
  code: string;
  name: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type FixturePaginateLargeCatalogItemsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixturePaginateLargeCatalogItemsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FixtureGetLargeCatalogItemsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetLargeCatalogItemsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FixtureFindLargeCatalogItemByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindLargeCatalogItemByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureFindLargeCatalogItemQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindLargeCatalogItemQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureCreateLargeCatalogItemMutationVariables = Exact<{
  payload: Types.FixtureCreateLargeCatalogItemInput;
}>;

export type FixtureCreateLargeCatalogItemMutation = {
  fixtureCreateLargeCatalogItem: {
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureCreateLargeCatalogItemsMutationVariables = Exact<{
  payload:
    | Array<Types.FixtureCreateLargeCatalogItemInput | null | undefined>
    | Types.FixtureCreateLargeCatalogItemInput;
}>;

export type FixtureCreateLargeCatalogItemsMutation = { fixtureCreateLargeCatalogItems: boolean };

export type FixtureUpdateLargeCatalogItemByIdMutationVariables = Exact<{
  payload: Types.FixtureUpdateLargeCatalogItemByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateLargeCatalogItemByIdMutation = {
  fixtureUpdateLargeCatalogItemById: {
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureUpdateLargeCatalogItemsMutationVariables = Exact<{
  payload: Types.FixtureUpdateLargeCatalogItemsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateLargeCatalogItemsMutation = {
  fixtureUpdateLargeCatalogItems: Array<{
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FixtureDeleteLargeCatalogItemByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteLargeCatalogItemByIdMutation = {
  fixtureDeleteLargeCatalogItemById: {
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureDeleteLargeCatalogItemsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteLargeCatalogItemsMutation = {
  fixtureDeleteLargeCatalogItems: Array<{
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FixtureRelationHostDialogFieldsFragment = {
  rowId: number;
  code: string;
  selectItemId: string | null;
  searchItemId: string | null;
  asyncItemId: string | null;
  gridItemId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  selectItem: { id: string; rowId: number; code: string; name: string } | null;
  searchItem: { id: string; rowId: number; code: string; name: string } | null;
  asyncItem: { id: string; rowId: number; code: string; name: string } | null;
  gridItem: { id: string; rowId: number; code: string; name: string } | null;
  multipleSelectItems: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
  } | null> | null;
  multipleSearchItems: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
  } | null> | null;
  asyncMultipleItems: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
  } | null> | null;
};

export type FixturePaginateRelationHostDialogsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixturePaginateRelationHostDialogsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FixtureGetRelationHostDialogsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetRelationHostDialogsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null>;
};

export type FixtureFindRelationHostDialogByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindRelationHostDialogByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureFindRelationHostDialogQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindRelationHostDialogQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureCreateRelationHostDialogMutationVariables = Exact<{
  payload: Types.FixtureCreateRelationHostDialogInput;
}>;

export type FixtureCreateRelationHostDialogMutation = {
  fixtureCreateRelationHostDialog: {
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureCreateRelationHostDialogsMutationVariables = Exact<{
  payload:
    | Array<Types.FixtureCreateRelationHostDialogInput | null | undefined>
    | Types.FixtureCreateRelationHostDialogInput;
}>;

export type FixtureCreateRelationHostDialogsMutation = {
  fixtureCreateRelationHostDialogs: boolean;
};

export type FixtureUpdateRelationHostDialogByIdMutationVariables = Exact<{
  payload: Types.FixtureUpdateRelationHostDialogByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateRelationHostDialogByIdMutation = {
  fixtureUpdateRelationHostDialogById: {
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureUpdateRelationHostDialogsMutationVariables = Exact<{
  payload: Types.FixtureUpdateRelationHostDialogsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateRelationHostDialogsMutation = {
  fixtureUpdateRelationHostDialogs: Array<{
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null>;
};

export type FixtureDeleteRelationHostDialogByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteRelationHostDialogByIdMutation = {
  fixtureDeleteRelationHostDialogById: {
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureDeleteRelationHostDialogsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteRelationHostDialogsMutation = {
  fixtureDeleteRelationHostDialogs: Array<{
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null>;
};

export type FixtureRelationHostViewAsyncMultipleItemFieldsFragment = {
  relationHostView: { id: string; rowId: number; code: string } | null;
  asyncMultipleItem: { id: string; rowId: number; code: string; name: string } | null;
};

export type FixtureRelationHostViewGridMultipleItemFieldsFragment = {
  relationHostView: { id: string; rowId: number; code: string } | null;
  gridMultipleItem: { id: string; rowId: number; code: string; name: string } | null;
};

export type FixtureGetRelationHostViewGridMultipleItemsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetRelationHostViewGridMultipleItemsQuery = {
  objects: Array<{
    relationHostViewId: string;
    gridMultipleItemId: string;
    relationHostView: { id: string; rowId: number; code: string } | null;
    gridMultipleItem: { id: string; rowId: number; code: string; name: string } | null;
  } | null>;
};

export type FixtureCreateRelationHostViewGridMultipleItemsMutationVariables = Exact<{
  payload:
    | Array<Types.FixtureCreateRelationHostViewGridMultipleItemInput | null | undefined>
    | Types.FixtureCreateRelationHostViewGridMultipleItemInput;
}>;

export type FixtureCreateRelationHostViewGridMultipleItemsMutation = {
  fixtureCreateRelationHostViewGridMultipleItems: boolean;
};

export type FixtureDeleteRelationHostViewGridMultipleItemsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteRelationHostViewGridMultipleItemsMutation = {
  fixtureDeleteRelationHostViewGridMultipleItems: Array<{
    relationHostView: { id: string; rowId: number; code: string } | null;
    gridMultipleItem: { id: string; rowId: number; code: string; name: string } | null;
  } | null>;
};

export type FixtureRelationHostViewMultipleSearchItemFieldsFragment = {
  relationHostView: { id: string; rowId: number; code: string } | null;
  multipleSearchItem: { id: string; rowId: number; code: string; name: string } | null;
};

export type FixtureRelationHostViewMultipleSelectItemFieldsFragment = {
  relationHostView: { id: string; rowId: number; code: string } | null;
  multipleSelectItem: { id: string; rowId: number; code: string; name: string } | null;
};

export type FixtureRelationHostViewFieldsFragment = {
  rowId: number;
  code: string;
  selectItemId: string | null;
  searchItemId: string | null;
  asyncItemId: string | null;
  gridItemId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  selectItem: { id: string; rowId: number; code: string; name: string } | null;
  searchItem: { id: string; rowId: number; code: string; name: string } | null;
  asyncItem: { id: string; rowId: number; code: string; name: string } | null;
  gridItem: { id: string; rowId: number; code: string; name: string } | null;
  multipleSelectItems: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
  } | null> | null;
  multipleSearchItems: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
  } | null> | null;
  asyncMultipleItems: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
  } | null> | null;
  gridMultipleItems: Array<{ id: string; rowId: number; code: string; name: string } | null> | null;
};

export type FixturePaginateRelationHostViewsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixturePaginateRelationHostViewsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FixtureGetRelationHostViewsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetRelationHostViewsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null>;
};

export type FixtureFindRelationHostViewByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindRelationHostViewByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureFindRelationHostViewQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindRelationHostViewQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureCreateRelationHostViewMutationVariables = Exact<{
  payload: Types.FixtureCreateRelationHostViewInput;
}>;

export type FixtureCreateRelationHostViewMutation = {
  fixtureCreateRelationHostView: {
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureCreateRelationHostViewsMutationVariables = Exact<{
  payload:
    | Array<Types.FixtureCreateRelationHostViewInput | null | undefined>
    | Types.FixtureCreateRelationHostViewInput;
}>;

export type FixtureCreateRelationHostViewsMutation = { fixtureCreateRelationHostViews: boolean };

export type FixtureUpdateRelationHostViewByIdMutationVariables = Exact<{
  payload: Types.FixtureUpdateRelationHostViewByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateRelationHostViewByIdMutation = {
  fixtureUpdateRelationHostViewById: {
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureUpdateRelationHostViewsMutationVariables = Exact<{
  payload: Types.FixtureUpdateRelationHostViewsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateRelationHostViewsMutation = {
  fixtureUpdateRelationHostViews: Array<{
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null>;
};

export type FixtureDeleteRelationHostViewByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteRelationHostViewByIdMutation = {
  fixtureDeleteRelationHostViewById: {
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null;
};

export type FixtureDeleteRelationHostViewsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteRelationHostViewsMutation = {
  fixtureDeleteRelationHostViews: Array<{
    rowId: number;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    selectItem: { id: string; rowId: number; code: string; name: string } | null;
    searchItem: { id: string; rowId: number; code: string; name: string } | null;
    asyncItem: { id: string; rowId: number; code: string; name: string } | null;
    gridItem: { id: string; rowId: number; code: string; name: string } | null;
    multipleSelectItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    multipleSearchItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    asyncMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
    gridMultipleItems: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
    } | null> | null;
  } | null>;
};

export type FixtureSmallCatalogItemFieldsFragment = {
  rowId: number;
  code: string;
  name: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type FixturePaginateSmallCatalogItemsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixturePaginateSmallCatalogItemsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FixtureGetSmallCatalogItemsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetSmallCatalogItemsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FixtureFindSmallCatalogItemByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindSmallCatalogItemByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureFindSmallCatalogItemQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindSmallCatalogItemQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureCreateSmallCatalogItemMutationVariables = Exact<{
  payload: Types.FixtureCreateSmallCatalogItemInput;
}>;

export type FixtureCreateSmallCatalogItemMutation = {
  fixtureCreateSmallCatalogItem: {
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureCreateSmallCatalogItemsMutationVariables = Exact<{
  payload:
    | Array<Types.FixtureCreateSmallCatalogItemInput | null | undefined>
    | Types.FixtureCreateSmallCatalogItemInput;
}>;

export type FixtureCreateSmallCatalogItemsMutation = { fixtureCreateSmallCatalogItems: boolean };

export type FixtureUpdateSmallCatalogItemByIdMutationVariables = Exact<{
  payload: Types.FixtureUpdateSmallCatalogItemByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateSmallCatalogItemByIdMutation = {
  fixtureUpdateSmallCatalogItemById: {
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureUpdateSmallCatalogItemsMutationVariables = Exact<{
  payload: Types.FixtureUpdateSmallCatalogItemsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateSmallCatalogItemsMutation = {
  fixtureUpdateSmallCatalogItems: Array<{
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FixtureDeleteSmallCatalogItemByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteSmallCatalogItemByIdMutation = {
  fixtureDeleteSmallCatalogItemById: {
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type FixtureDeleteSmallCatalogItemsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteSmallCatalogItemsMutation = {
  fixtureDeleteSmallCatalogItems: Array<{
    rowId: number;
    code: string;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type FixtureStatefulItemFieldsFragment = {
  rowId: number;
  code: string;
  channel: string | null;
  stateId: string;
  createdAt: string | null;
  updatedAt: string | null;
  state: {
    id: string;
    rowId: number;
    code: string;
    nameI18n: any;
    translatedLocales: Array<string> | null;
    color: string | null;
    isInitial: boolean;
    isMinimum: boolean;
    sort: number | null;
  } | null;
};

export type FixturePaginateStatefulItemsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixturePaginateStatefulItemsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type FixtureGetStatefulItemsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureGetStatefulItemsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    channel: string | null;
    stateId: string;
    createdAt: string | null;
    updatedAt: string | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null>;
};

export type FixtureFindStatefulItemByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindStatefulItemByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    channel: string | null;
    stateId: string;
    createdAt: string | null;
    updatedAt: string | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type FixtureFindStatefulItemQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureFindStatefulItemQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    channel: string | null;
    stateId: string;
    createdAt: string | null;
    updatedAt: string | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type FixtureCreateStatefulItemMutationVariables = Exact<{
  payload: Types.FixtureCreateStatefulItemInput;
}>;

export type FixtureCreateStatefulItemMutation = {
  fixtureCreateStatefulItem: {
    rowId: number;
    code: string;
    channel: string | null;
    stateId: string;
    createdAt: string | null;
    updatedAt: string | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type FixtureUpdateStatefulItemByIdMutationVariables = Exact<{
  payload: Types.FixtureUpdateStatefulItemByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureUpdateStatefulItemByIdMutation = {
  fixtureUpdateStatefulItemById: {
    rowId: number;
    code: string;
    channel: string | null;
    stateId: string;
    createdAt: string | null;
    updatedAt: string | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type FixtureDeleteStatefulItemByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type FixtureDeleteStatefulItemByIdMutation = {
  fixtureDeleteStatefulItemById: {
    rowId: number;
    code: string;
    channel: string | null;
    stateId: string;
    createdAt: string | null;
    updatedAt: string | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type FixtureTransitionStatefulItemMutationVariables = Exact<{
  payload: Types.FixtureTransitionStatefulItemInput;
}>;

export type FixtureTransitionStatefulItemMutation = {
  fixtureTransitionStatefulItem: {
    rowId: number;
    code: string;
    channel: string | null;
    stateId: string;
    createdAt: string | null;
    updatedAt: string | null;
    state: {
      id: string;
      rowId: number;
      code: string;
      nameI18n: any;
      translatedLocales: Array<string> | null;
      color: string | null;
      isInitial: boolean;
      isMinimum: boolean;
      sort: number | null;
    } | null;
  } | null;
};

export type HubAppFieldsFragment = {
  rowId: number;
  code: string;
  name: string;
  description: string | null;
  url: string;
  icon: string | null;
  color: string | null;
  sort: number | null;
  applicationId: string;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type HubPaginateAppsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type HubPaginateAppsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type HubGetAppsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type HubGetAppsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    url: string;
    icon: string | null;
    color: string | null;
    sort: number | null;
    applicationId: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type HubFindAppByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type HubFindAppByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    url: string;
    icon: string | null;
    color: string | null;
    sort: number | null;
    applicationId: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type HubFindAppQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type HubFindAppQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    url: string;
    icon: string | null;
    color: string | null;
    sort: number | null;
    applicationId: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type HubCreateAppMutationVariables = Exact<{
  payload: Types.HubCreateAppInput;
}>;

export type HubCreateAppMutation = {
  hubCreateApp: {
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    url: string;
    icon: string | null;
    color: string | null;
    sort: number | null;
    applicationId: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    credentials: { hubServerUrl: string; code: string; secret: string; redirectUri: string } | null;
  } | null;
};

export type HubUpdateAppByIdMutationVariables = Exact<{
  payload: Types.HubUpdateAppByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type HubUpdateAppByIdMutation = {
  hubUpdateAppById: {
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    url: string;
    icon: string | null;
    color: string | null;
    sort: number | null;
    applicationId: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type HubDeleteAppByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type HubDeleteAppByIdMutation = {
  hubDeleteAppById: {
    rowId: number;
    code: string;
    name: string;
    description: string | null;
    url: string;
    icon: string | null;
    color: string | null;
    sort: number | null;
    applicationId: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type HubMyPreferencesAppQueryVariables = Exact<{ [key: string]: never }>;

export type HubMyPreferencesAppQuery = {
  objects: Array<{ appId: string; isFavorite: boolean; x: number | null; y: number | null }>;
};

export type HubToggleFavoriteAppMutationVariables = Exact<{
  payload: Types.HubToggleFavoriteAppInput;
}>;

export type HubToggleFavoriteAppMutation = {
  hubToggleFavoriteApp: { appId: string; isFavorite: boolean };
};

export type HubSaveMyLaunchpadLayoutAppMutationVariables = Exact<{
  payload: Types.HubSaveMyLaunchpadLayoutInput;
}>;

export type HubSaveMyLaunchpadLayoutAppMutation = { hubSaveMyLaunchpadLayoutApp: boolean };

export type IamAccountFieldsFragment = {
  rowId: number;
  type: Types.IamAccountTypeEnum;
  code: string | null;
  email: string | null;
  username: string;
  isActive: boolean;
  clientId: string;
  tags: Array<string> | null;
  scopes: Array<string> | null;
  dApplicationCodes: Array<string>;
  dPermissions: any;
  dTenants: Array<string>;
  dAncestorTenants: Array<string>;
  hasAddChildTenants: boolean;
  meta: any;
  managedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  client: {
    id: string;
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
  } | null;
  roles: Array<{
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
  } | null> | null;
  tenants: Array<{
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
  } | null> | null;
  user: {
    id: string;
    rowId: number;
    name: string;
    surname: string | null;
    mobile: string | null;
    langId: string | null;
    isTwoFactorAuthenticationEnabled: boolean;
    twoFactorAuthenticationLastUsedStep: number | null;
    twoFactorAuthenticationFailedAttempts: number;
    twoFactorAuthenticationLockedUntil: string | null;
    twoFactorAuthenticationChallengeExpiresAt: string | null;
    meta: any;
  } | null;
};

export type IamPaginateAccountsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamPaginateAccountsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type IamGetAccountsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamGetAccountsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    clientId: string;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
    tenants: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
    user: {
      id: string;
      rowId: number;
      name: string;
      surname: string | null;
      mobile: string | null;
      langId: string | null;
      isTwoFactorAuthenticationEnabled: boolean;
      twoFactorAuthenticationLastUsedStep: number | null;
      twoFactorAuthenticationFailedAttempts: number;
      twoFactorAuthenticationLockedUntil: string | null;
      twoFactorAuthenticationChallengeExpiresAt: string | null;
      meta: any;
    } | null;
  } | null>;
};

export type IamFindAccountByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamFindAccountByIdQuery = {
  object: {
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    clientId: string;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
    tenants: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
    user: {
      id: string;
      rowId: number;
      name: string;
      surname: string | null;
      mobile: string | null;
      langId: string | null;
      isTwoFactorAuthenticationEnabled: boolean;
      twoFactorAuthenticationLastUsedStep: number | null;
      twoFactorAuthenticationFailedAttempts: number;
      twoFactorAuthenticationLockedUntil: string | null;
      twoFactorAuthenticationChallengeExpiresAt: string | null;
      meta: any;
    } | null;
  } | null;
};

export type IamCreateAccountMutationVariables = Exact<{
  payload: Types.IamCreateAccountInput;
}>;

export type IamCreateAccountMutation = {
  iamCreateAccount: {
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    clientId: string;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
    tenants: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
    user: {
      id: string;
      rowId: number;
      name: string;
      surname: string | null;
      mobile: string | null;
      langId: string | null;
      isTwoFactorAuthenticationEnabled: boolean;
      twoFactorAuthenticationLastUsedStep: number | null;
      twoFactorAuthenticationFailedAttempts: number;
      twoFactorAuthenticationLockedUntil: string | null;
      twoFactorAuthenticationChallengeExpiresAt: string | null;
      meta: any;
    } | null;
  } | null;
};

export type IamUpdateAccountByIdMutationVariables = Exact<{
  payload: Types.IamUpdateAccountByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamUpdateAccountByIdMutation = {
  iamUpdateAccountById: {
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    clientId: string;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
    tenants: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
    user: {
      id: string;
      rowId: number;
      name: string;
      surname: string | null;
      mobile: string | null;
      langId: string | null;
      isTwoFactorAuthenticationEnabled: boolean;
      twoFactorAuthenticationLastUsedStep: number | null;
      twoFactorAuthenticationFailedAttempts: number;
      twoFactorAuthenticationLockedUntil: string | null;
      twoFactorAuthenticationChallengeExpiresAt: string | null;
      meta: any;
    } | null;
  } | null;
};

export type IamDeleteAccountByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeleteAccountByIdMutation = {
  iamDeleteAccountById: {
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    clientId: string;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
    tenants: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
    user: {
      id: string;
      rowId: number;
      name: string;
      surname: string | null;
      mobile: string | null;
      langId: string | null;
      isTwoFactorAuthenticationEnabled: boolean;
      twoFactorAuthenticationLastUsedStep: number | null;
      twoFactorAuthenticationFailedAttempts: number;
      twoFactorAuthenticationLockedUntil: string | null;
      twoFactorAuthenticationChallengeExpiresAt: string | null;
      meta: any;
    } | null;
  } | null;
};

export type IamMeAccountQueryVariables = Exact<{ [key: string]: never }>;

export type IamMeAccountQuery = {
  iamMeAvatarAccount: string | null;
  iamMeAccount: {
    id: string;
    email: string | null;
    username: string;
    dPermissions: any;
    tenants: Array<{ id: string; name: string } | null> | null;
    user: {
      id: string;
      name: string;
      surname: string | null;
      mobile: string | null;
      langId: string | null;
      meta: any;
    } | null;
    roles: Array<{
      id: string;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
    } | null> | null;
  };
};

export type IamAddMeMetaItemsMutationVariables = Exact<{
  payload: Types.IamMeMetaItemsInput;
}>;

export type IamAddMeMetaItemsMutation = { iamAddMeMetaItems: any };

export type IamRemoveMeMetaItemsMutationVariables = Exact<{
  payload: Types.IamMeMetaItemsInput;
}>;

export type IamRemoveMeMetaItemsMutation = { iamRemoveMeMetaItems: any };

export type IamMeAvatarAccountQueryVariables = Exact<{ [key: string]: never }>;

export type IamMeAvatarAccountQuery = { iamMeAvatarAccount: string | null };

export type IamCheckUniqueUsernameAccountQueryVariables = Exact<{
  username: string;
  avoidUsernames?: Array<string> | string | null | undefined;
}>;

export type IamCheckUniqueUsernameAccountQuery = { iamCheckUniqueUsernameAccount: boolean };

export type IamCheckUniqueEmailAccountQueryVariables = Exact<{
  email: string;
  avoidEmails?: Array<string> | string | null | undefined;
}>;

export type IamCheckUniqueEmailAccountQuery = { iamCheckUniqueEmailAccount: boolean };

export type IamUpdateMeAccountMutationVariables = Exact<{
  payload: Types.IamUpdateMeAccountInput;
}>;

export type IamUpdateMeAccountMutation = {
  iamUpdateMeAccount: {
    id: string;
    email: string | null;
    username: string;
    user: {
      id: string;
      name: string;
      surname: string | null;
      mobile: string | null;
      langId: string | null;
    } | null;
  };
};

export type IamChangePasswordMeAccountMutationVariables = Exact<{
  currentPassword: string;
  newPassword: string;
}>;

export type IamChangePasswordMeAccountMutation = { iamChangePasswordMeAccount: boolean };

export type IamMeTwoFactorAccountQueryVariables = Exact<{ [key: string]: never }>;

export type IamMeTwoFactorAccountQuery = {
  iamMeTwoFactorAccount: {
    isAvailable: boolean;
    isRequired: boolean;
    isEnabled: boolean;
    remainingRecoveryCodes: number;
  };
};

export type IamEnrollTwoFactorMeAccountMutationVariables = Exact<{ [key: string]: never }>;

export type IamEnrollTwoFactorMeAccountMutation = {
  iamEnrollTwoFactorMeAccount: { otpauthUri: string; secret: string };
};

export type IamActivateTwoFactorMeAccountMutationVariables = Exact<{
  code: string;
}>;

export type IamActivateTwoFactorMeAccountMutation = {
  iamActivateTwoFactorMeAccount: { recoveryCodes: Array<string> };
};

export type IamDisableTwoFactorMeAccountMutationVariables = Exact<{
  code?: string | null | undefined;
  recoveryCode?: string | null | undefined;
}>;

export type IamDisableTwoFactorMeAccountMutation = { iamDisableTwoFactorMeAccount: boolean };

export type IamRegenerateTwoFactorRecoveryCodesMeAccountMutationVariables = Exact<{
  code: string;
}>;

export type IamRegenerateTwoFactorRecoveryCodesMeAccountMutation = {
  iamRegenerateTwoFactorRecoveryCodesMeAccount: { recoveryCodes: Array<string> };
};

export type IamResetTwoFactorAccountMutationVariables = Exact<{
  id: string | number;
}>;

export type IamResetTwoFactorAccountMutation = { iamResetTwoFactorAccount: boolean };

export type IamBoundedContextFieldsFragment = {
  rowId: number;
  name: string;
  root: string;
  sort: number | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type IamPaginateBoundedContextsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamPaginateBoundedContextsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type IamGetBoundedContextsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamGetBoundedContextsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    name: string;
    root: string;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type IamFindBoundedContextByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamFindBoundedContextByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    root: string;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamCreateBoundedContextMutationVariables = Exact<{
  payload: Types.IamCreateBoundedContextInput;
}>;

export type IamCreateBoundedContextMutation = {
  iamCreateBoundedContext: {
    rowId: number;
    name: string;
    root: string;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamUpdateBoundedContextByIdMutationVariables = Exact<{
  payload: Types.IamUpdateBoundedContextByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamUpdateBoundedContextByIdMutation = {
  iamUpdateBoundedContextById: {
    rowId: number;
    name: string;
    root: string;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamDeleteBoundedContextByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeleteBoundedContextByIdMutation = {
  iamDeleteBoundedContextById: {
    rowId: number;
    name: string;
    root: string;
    sort: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamPermissionRoleFieldsFragment = {
  permission: { id: string; rowId: number; name: string } | null;
  role: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
  } | null;
};

export type IamGetPermissionsRolesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamGetPermissionsRolesQuery = {
  objects: Array<{
    permissionId: string;
    roleId: string;
    permission: { id: string; rowId: number; name: string } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type IamCreatePermissionsRolesMutationVariables = Exact<{
  payload:
    | Array<Types.IamCreatePermissionRoleInput | null | undefined>
    | Types.IamCreatePermissionRoleInput;
}>;

export type IamCreatePermissionsRolesMutation = { iamCreatePermissionsRoles: boolean };

export type IamDeletePermissionsRolesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeletePermissionsRolesMutation = {
  iamDeletePermissionsRoles: Array<{
    permission: { id: string; rowId: number; name: string } | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type IamPermissionFieldsFragment = {
  rowId: number;
  name: string;
  boundedContextId: string;
  createdAt: string | null;
  updatedAt: string | null;
  boundedContext: {
    id: string;
    rowId: number;
    name: string;
    root: string;
    sort: number | null;
    isActive: boolean;
  } | null;
  roles: Array<{
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
  } | null> | null;
};

export type IamPaginatePermissionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamPaginatePermissionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type IamFindPermissionByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamFindPermissionByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    boundedContextId: string;
    createdAt: string | null;
    updatedAt: string | null;
    boundedContext: {
      id: string;
      rowId: number;
      name: string;
      root: string;
      sort: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type IamCreatePermissionMutationVariables = Exact<{
  payload: Types.IamCreatePermissionInput;
}>;

export type IamCreatePermissionMutation = {
  iamCreatePermission: {
    rowId: number;
    name: string;
    boundedContextId: string;
    createdAt: string | null;
    updatedAt: string | null;
    boundedContext: {
      id: string;
      rowId: number;
      name: string;
      root: string;
      sort: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type IamUpdatePermissionByIdMutationVariables = Exact<{
  payload: Types.IamUpdatePermissionByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamUpdatePermissionByIdMutation = {
  iamUpdatePermissionById: {
    rowId: number;
    name: string;
    boundedContextId: string;
    createdAt: string | null;
    updatedAt: string | null;
    boundedContext: {
      id: string;
      rowId: number;
      name: string;
      root: string;
      sort: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type IamDeletePermissionByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeletePermissionByIdMutation = {
  iamDeletePermissionById: {
    rowId: number;
    name: string;
    boundedContextId: string;
    createdAt: string | null;
    updatedAt: string | null;
    boundedContext: {
      id: string;
      rowId: number;
      name: string;
      root: string;
      sort: number | null;
      isActive: boolean;
    } | null;
    roles: Array<{
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null> | null;
  } | null;
};

export type IamRoleAccountFieldsFragment = {
  role: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
  } | null;
  account: {
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
  } | null;
};

export type IamRoleFieldsFragment = {
  rowId: number;
  name: string;
  code: string | null;
  defaultRedirection: string | null;
  hasHiddenVerticalNavigation: boolean | null;
  isMaster: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  permissions: Array<{ id: string; rowId: number; name: string } | null> | null;
  accounts: Array<{
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
  } | null> | null;
};

export type IamPaginateRolesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamPaginateRolesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type IamFindRoleByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamFindRoleByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    permissions: Array<{ id: string; rowId: number; name: string } | null> | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type IamCreateRoleMutationVariables = Exact<{
  payload: Types.IamCreateRoleInput;
}>;

export type IamCreateRoleMutation = {
  iamCreateRole: {
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    permissions: Array<{ id: string; rowId: number; name: string } | null> | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type IamUpdateRoleByIdMutationVariables = Exact<{
  payload: Types.IamUpdateRoleByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamUpdateRoleByIdMutation = {
  iamUpdateRoleById: {
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    permissions: Array<{ id: string; rowId: number; name: string } | null> | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type IamDeleteRoleByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeleteRoleByIdMutation = {
  iamDeleteRoleById: {
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    permissions: Array<{ id: string; rowId: number; name: string } | null> | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type IamTagFieldsFragment = {
  rowId: number;
  name: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type IamPaginateTagsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamPaginateTagsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type IamFindTagByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamFindTagByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamCreateTagMutationVariables = Exact<{
  payload: Types.IamCreateTagInput;
}>;

export type IamCreateTagMutation = {
  iamCreateTag: {
    rowId: number;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamUpdateTagByIdMutationVariables = Exact<{
  payload: Types.IamUpdateTagByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamUpdateTagByIdMutation = {
  iamUpdateTagById: {
    rowId: number;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamDeleteTagByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeleteTagByIdMutation = {
  iamDeleteTagById: {
    rowId: number;
    name: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type IamTenantAccountFieldsFragment = {
  tenant: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
  } | null;
  account: {
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    dAncestorTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
  } | null;
};

export type IamTenantFieldsFragment = {
  rowId: number;
  parentId: string | null;
  name: string;
  code: string | null;
  logo: any;
  isActive: boolean;
  meta: any;
  managedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  parent: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
  } | null;
  accounts: Array<{
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
    managedBy: string | null;
  } | null> | null;
};

export type IamPaginateTenantsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamPaginateTenantsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type IamGetTenantsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamGetTenantsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    parentId: string | null;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    parent: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
  } | null>;
};

export type IamFindTenantByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamFindTenantByIdQuery = {
  object: {
    id: string;
    rowId: number;
    parentId: string | null;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    parent: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
  } | null;
};

export type IamCreateTenantMutationVariables = Exact<{
  payload: Types.IamCreateTenantInput;
}>;

export type IamCreateTenantMutation = {
  iamCreateTenant: {
    rowId: number;
    parentId: string | null;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    parent: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
  } | null;
};

export type IamUpdateTenantByIdMutationVariables = Exact<{
  payload: Types.IamUpdateTenantByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamUpdateTenantByIdMutation = {
  iamUpdateTenantById: {
    rowId: number;
    parentId: string | null;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    parent: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
  } | null;
};

export type IamDeleteTenantByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeleteTenantByIdMutation = {
  iamDeleteTenantById: {
    rowId: number;
    parentId: string | null;
    name: string;
    code: string | null;
    logo: any;
    isActive: boolean;
    meta: any;
    managedBy: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    parent: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      logo: any;
      isActive: boolean;
      meta: any;
      managedBy: string | null;
    } | null;
    accounts: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
      managedBy: string | null;
    } | null> | null;
  } | null;
};

export type IamUserFieldsFragment = {
  rowId: number;
  accountId: string;
  name: string;
  surname: string | null;
  mobile: string | null;
  langId: string | null;
  isTwoFactorAuthenticationEnabled: boolean;
  twoFactorAuthenticationLastUsedStep: number | null;
  twoFactorAuthenticationFailedAttempts: number;
  twoFactorAuthenticationLockedUntil: string | null;
  twoFactorAuthenticationChallengeExpiresAt: string | null;
  rememberTokenExpiresAt: string | null;
  meta: any;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  account: {
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    meta: any;
  } | null;
};

export type IamDeleteUserByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamDeleteUserByIdMutation = {
  iamDeleteUserById: {
    rowId: number;
    accountId: string;
    name: string;
    surname: string | null;
    mobile: string | null;
    langId: string | null;
    isTwoFactorAuthenticationEnabled: boolean;
    twoFactorAuthenticationLastUsedStep: number | null;
    twoFactorAuthenticationFailedAttempts: number;
    twoFactorAuthenticationLockedUntil: string | null;
    twoFactorAuthenticationChallengeExpiresAt: string | null;
    rememberTokenExpiresAt: string | null;
    meta: any;
    failedLoginAttempts: number;
    lockedUntil: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    account: {
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      meta: any;
    } | null;
  } | null;
};

export type IamCountAccountsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamCountAccountsQuery = { count: number | null };

export type IamGetAccountTypesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type IamGetAccountTypesQuery = {
  objects: Array<{ id: string; type: Types.IamAccountTypeEnum } | null>;
};

export type OAuthAccessTokenFieldsFragment = {
  rowId: number;
  clientId: string;
  accountId: string | null;
  isRevoked: boolean;
  expiresAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  client: {
    id: string;
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
  } | null;
  refreshToken: {
    id: string;
    rowId: number;
    tokenHash: string;
    authorizationCodeId: string;
    isRevoked: boolean;
    expiresAt: string | null;
  } | null;
};

export type OAuthPaginateAccessTokensQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthPaginateAccessTokensQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type OAuthGetAccessTokensQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthGetAccessTokensQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    clientId: string;
    accountId: string | null;
    isRevoked: boolean;
    expiresAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
    refreshToken: {
      id: string;
      rowId: number;
      tokenHash: string;
      authorizationCodeId: string;
      isRevoked: boolean;
      expiresAt: string | null;
    } | null;
  } | null>;
};

export type OAuthDeleteAccessTokenByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthDeleteAccessTokenByIdMutation = {
  oAuthDeleteAccessTokenById: {
    rowId: number;
    clientId: string;
    accountId: string | null;
    isRevoked: boolean;
    expiresAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
    refreshToken: {
      id: string;
      rowId: number;
      tokenHash: string;
      authorizationCodeId: string;
      isRevoked: boolean;
      expiresAt: string | null;
    } | null;
  } | null;
};

export type OAuthApplicationFieldsFragment = {
  rowId: number;
  code: string;
  name: string;
  tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
  createdAt: string | null;
  updatedAt: string | null;
  clients: Array<{
    id: string;
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
  } | null> | null;
};

export type OAuthPaginateApplicationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthPaginateApplicationsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type OAuthGetApplicationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthGetApplicationsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    createdAt: string | null;
    updatedAt: string | null;
    clients: Array<{
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null> | null;
  } | null>;
};

export type OAuthFindApplicationByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthFindApplicationByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    createdAt: string | null;
    updatedAt: string | null;
    clients: Array<{
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type OAuthCreateApplicationMutationVariables = Exact<{
  payload: Types.OAuthCreateApplicationInput;
}>;

export type OAuthCreateApplicationMutation = {
  oAuthCreateApplication: {
    rowId: number;
    code: string;
    name: string;
    tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    createdAt: string | null;
    updatedAt: string | null;
    clients: Array<{
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type OAuthUpdateApplicationByIdMutationVariables = Exact<{
  payload: Types.OAuthUpdateApplicationByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthUpdateApplicationByIdMutation = {
  oAuthUpdateApplicationById: {
    rowId: number;
    code: string;
    name: string;
    tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    createdAt: string | null;
    updatedAt: string | null;
    clients: Array<{
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type OAuthDeleteApplicationByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthDeleteApplicationByIdMutation = {
  oAuthDeleteApplicationById: {
    rowId: number;
    code: string;
    name: string;
    tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    createdAt: string | null;
    updatedAt: string | null;
    clients: Array<{
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null> | null;
  } | null;
};

export type OAuthAuthorizationCodeFieldsFragment = {
  rowId: number;
  code: string;
  clientId: string;
  accountId: string;
  redirectUri: string;
  scopes: any;
  codeChallenge: string | null;
  codeChallengeMethod: string | null;
  expiresAt: string;
  isUsed: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  client: {
    id: string;
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
  } | null;
};

export type OAuthPaginateAuthorizationCodesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthPaginateAuthorizationCodesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type OAuthFindAuthorizationCodeByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthFindAuthorizationCodeByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    clientId: string;
    accountId: string;
    redirectUri: string;
    scopes: any;
    codeChallenge: string | null;
    codeChallengeMethod: string | null;
    expiresAt: string;
    isUsed: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type OAuthDeleteAuthorizationCodeByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthDeleteAuthorizationCodeByIdMutation = {
  oAuthDeleteAuthorizationCodeById: {
    rowId: number;
    code: string;
    clientId: string;
    accountId: string;
    redirectUri: string;
    scopes: any;
    codeChallenge: string | null;
    codeChallengeMethod: string | null;
    expiresAt: string;
    isUsed: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    client: {
      id: string;
      rowId: number;
      grantType: Types.OAuthClientGrantTypeEnum;
      scopeOptions: Array<string> | null;
      name: string;
      isMaster: boolean;
      authUrl: string | null;
      redirect: string | null;
      accessTokenLifetimeSeconds: number | null;
      refreshTokenLifetimeSeconds: number | null;
      isActive: boolean;
    } | null;
  } | null;
};

export type OAuthClientFieldsFragment = {
  rowId: number;
  grantType: Types.OAuthClientGrantTypeEnum;
  scopeOptions: Array<string> | null;
  name: string;
  isMaster: boolean;
  authUrl: string | null;
  redirect: string | null;
  accessTokenLifetimeSeconds: number | null;
  refreshTokenLifetimeSeconds: number | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  applications: Array<{
    id: string;
    rowId: number;
    code: string;
    name: string;
    tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
  } | null> | null;
};

export type OAuthPaginateClientsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthPaginateClientsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type OAuthGetClientsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthGetClientsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    applications: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    } | null> | null;
  } | null>;
};

export type OAuthFindClientByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthFindClientByIdQuery = {
  object: {
    id: string;
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    applications: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    } | null> | null;
  } | null;
};

export type OAuthCreateClientMutationVariables = Exact<{
  payload: Types.OAuthCreateClientInput;
}>;

export type OAuthCreateClientMutation = {
  oAuthCreateClient: {
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    applications: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    } | null> | null;
  } | null;
};

export type OAuthUpdateClientByIdMutationVariables = Exact<{
  payload: Types.OAuthUpdateClientByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthUpdateClientByIdMutation = {
  oAuthUpdateClientById: {
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    applications: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    } | null> | null;
  } | null;
};

export type OAuthDeleteClientByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthDeleteClientByIdMutation = {
  oAuthDeleteClientById: {
    rowId: number;
    grantType: Types.OAuthClientGrantTypeEnum;
    scopeOptions: Array<string> | null;
    name: string;
    isMaster: boolean;
    authUrl: string | null;
    redirect: string | null;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
    applications: Array<{
      id: string;
      rowId: number;
      code: string;
      name: string;
      tokenEndpointAuthMethod: Types.OAuthApplicationTokenEndpointAuthMethodEnum;
    } | null> | null;
  } | null;
};

export type OAuthRefreshTokenFieldsFragment = {
  rowId: number;
  accessTokenId: string;
  tokenHash: string;
  authorizationCodeId: string;
  isRevoked: boolean;
  expiresAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  accessToken: {
    id: string;
    rowId: number;
    accountId: string | null;
    isRevoked: boolean;
    expiresAt: string | null;
  } | null;
  authorizationCode: {
    id: string;
    rowId: number;
    code: string;
    accountId: string;
    redirectUri: string;
    scopes: any;
    codeChallenge: string | null;
    codeChallengeMethod: string | null;
    resource: string | null;
    expiresAt: string;
    isUsed: boolean;
  } | null;
};

export type OAuthPaginateRefreshTokensQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthPaginateRefreshTokensQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type OAuthDeleteRefreshTokenByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthDeleteRefreshTokenByIdMutation = {
  oAuthDeleteRefreshTokenById: {
    rowId: number;
    accessTokenId: string;
    tokenHash: string;
    authorizationCodeId: string;
    isRevoked: boolean;
    expiresAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    accessToken: {
      id: string;
      rowId: number;
      accountId: string | null;
      isRevoked: boolean;
      expiresAt: string | null;
    } | null;
    authorizationCode: {
      id: string;
      rowId: number;
      code: string;
      accountId: string;
      redirectUri: string;
      scopes: any;
      codeChallenge: string | null;
      codeChallengeMethod: string | null;
      resource: string | null;
      expiresAt: string;
      isUsed: boolean;
    } | null;
  } | null;
};

export type OAuthScopeFieldsFragment = {
  rowId: number;
  code: string;
  name: string;
  roleIds: Array<string> | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type OAuthPaginateScopesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthPaginateScopesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type OAuthFindScopeByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthFindScopeByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    name: string;
    roleIds: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type OAuthCreateScopeMutationVariables = Exact<{
  payload: Types.OAuthCreateScopeInput;
}>;

export type OAuthCreateScopeMutation = {
  oAuthCreateScope: {
    rowId: number;
    code: string;
    name: string;
    roleIds: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type OAuthUpdateScopeByIdMutationVariables = Exact<{
  payload: Types.OAuthUpdateScopeByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthUpdateScopeByIdMutation = {
  oAuthUpdateScopeById: {
    rowId: number;
    code: string;
    name: string;
    roleIds: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type OAuthDeleteScopeByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthDeleteScopeByIdMutation = {
  oAuthDeleteScopeById: {
    rowId: number;
    code: string;
    name: string;
    roleIds: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type OAuthCountAccessTokensQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthCountAccessTokensQuery = { count: number | null };

export type OAuthGetClientGrantTypesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthGetClientGrantTypesQuery = {
  objects: Array<{ id: string; grantType: Types.OAuthClientGrantTypeEnum } | null>;
};

export type OAuthGetRecentAccessTokensQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type OAuthGetRecentAccessTokensQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    isRevoked: boolean;
    expiresAt: string | null;
    createdAt: string | null;
  } | null>;
};

export type QueueManagerJobJsonFieldsFragment = {
  id: string | null;
  name: string;
  timestamp: number;
  processedOn: number | null;
  finishedOn: number | null;
  attemptsMade: number;
  failedReason: string | null;
  stacktrace: Array<string>;
  data: any;
  returnValue: any;
  opts: any;
  delay: number | null;
  progress: any;
};

export type QueueManagerQueueSummaryFieldsFragment = {
  name: string;
  isPaused: boolean;
  counts: {
    latest: number;
    active: number;
    waiting: number;
    waitingChildren: number;
    prioritized: number;
    completed: number;
    failed: number;
    delayed: number;
    paused: number;
  };
  retention: {
    completed: { count: number | null; age: number | null } | null;
    failed: { count: number | null; age: number | null } | null;
  } | null;
};

export type QueueManagerGetQueuesQueryVariables = Exact<{ [key: string]: never }>;

export type QueueManagerGetQueuesQuery = {
  queues: Array<{
    name: string;
    isPaused: boolean;
    counts: {
      latest: number;
      active: number;
      waiting: number;
      waitingChildren: number;
      prioritized: number;
      completed: number;
      failed: number;
      delayed: number;
      paused: number;
    };
    retention: {
      completed: { count: number | null; age: number | null } | null;
      failed: { count: number | null; age: number | null } | null;
    } | null;
  }>;
};

export type QueueManagerFindQueueQueryVariables = Exact<{
  name: string;
}>;

export type QueueManagerFindQueueQuery = {
  queue: {
    name: string;
    isPaused: boolean;
    counts: {
      latest: number;
      active: number;
      waiting: number;
      waitingChildren: number;
      prioritized: number;
      completed: number;
      failed: number;
      delayed: number;
      paused: number;
    };
    retention: {
      completed: { count: number | null; age: number | null } | null;
      failed: { count: number | null; age: number | null } | null;
    } | null;
  } | null;
};

export type QueueManagerPaginateJobsQueryVariables = Exact<{
  queueName: string;
  status: string;
  page: number;
  pageSize: number;
}>;

export type QueueManagerPaginateJobsQuery = {
  jobs: {
    totalCount: number;
    page: number;
    pageSize: number;
    jobs: Array<{
      id: string | null;
      name: string;
      timestamp: number;
      processedOn: number | null;
      finishedOn: number | null;
      attemptsMade: number;
      failedReason: string | null;
      stacktrace: Array<string>;
      data: any;
      returnValue: any;
      opts: any;
      delay: number | null;
      progress: any;
    }>;
  };
};

export type QueueManagerFindJobQueryVariables = Exact<{
  queueName: string;
  jobId: string;
}>;

export type QueueManagerFindJobQuery = {
  job: {
    state: string;
    logs: Array<string>;
    json: {
      id: string | null;
      name: string;
      timestamp: number;
      processedOn: number | null;
      finishedOn: number | null;
      attemptsMade: number;
      failedReason: string | null;
      stacktrace: Array<string>;
      data: any;
      returnValue: any;
      opts: any;
      delay: number | null;
      progress: any;
    };
  } | null;
};

export type QueueManagerGetRedisStatsQueryVariables = Exact<{ [key: string]: never }>;

export type QueueManagerGetRedisStatsQuery = {
  stats: {
    version: string;
    mode: string;
    port: number;
    os: string;
    uptime: number;
    memory: { used: number; total: number; peak: number; fragmentationRatio: number };
    clients: { connected: number; blocked: number };
  };
};

export type QueueManagerRetryJobMutationVariables = Exact<{
  queueName: string;
  jobId: string;
}>;

export type QueueManagerRetryJobMutation = { queueManagerRetryJob: boolean };

export type QueueManagerRetryAllJobsMutationVariables = Exact<{
  queueName: string;
}>;

export type QueueManagerRetryAllJobsMutation = { queueManagerRetryAllJobs: boolean };

export type QueueManagerPromoteJobMutationVariables = Exact<{
  queueName: string;
  jobId: string;
}>;

export type QueueManagerPromoteJobMutation = { queueManagerPromoteJob: boolean };

export type QueueManagerPromoteAllJobsMutationVariables = Exact<{
  queueName: string;
}>;

export type QueueManagerPromoteAllJobsMutation = { queueManagerPromoteAllJobs: boolean };

export type QueueManagerPauseQueueMutationVariables = Exact<{
  queueName: string;
}>;

export type QueueManagerPauseQueueMutation = { queueManagerPauseQueue: boolean };

export type QueueManagerResumeQueueMutationVariables = Exact<{
  queueName: string;
}>;

export type QueueManagerResumeQueueMutation = { queueManagerResumeQueue: boolean };

export type QueueManagerAddJobMutationVariables = Exact<{
  queueName: string;
  name: string;
  data: any;
  opts?: any;
}>;

export type QueueManagerAddJobMutation = {
  job: {
    id: string | null;
    name: string;
    timestamp: number;
    processedOn: number | null;
    finishedOn: number | null;
    attemptsMade: number;
    failedReason: string | null;
    stacktrace: Array<string>;
    data: any;
    returnValue: any;
    opts: any;
    delay: number | null;
    progress: any;
  };
};

export type QueueManagerDuplicateJobMutationVariables = Exact<{
  queueName: string;
  jobId: string;
  name: string;
  data: any;
  opts?: any;
}>;

export type QueueManagerDuplicateJobMutation = {
  job: {
    id: string | null;
    name: string;
    timestamp: number;
    processedOn: number | null;
    finishedOn: number | null;
    attemptsMade: number;
    failedReason: string | null;
    stacktrace: Array<string>;
    data: any;
    returnValue: any;
    opts: any;
    delay: number | null;
    progress: any;
  };
};

export type QueueManagerUpdateJobDataMutationVariables = Exact<{
  queueName: string;
  jobId: string;
  data: any;
}>;

export type QueueManagerUpdateJobDataMutation = { queueManagerUpdateJobData: boolean };

export type QueueManagerCleanQueueMutationVariables = Exact<{
  queueName: string;
  status: string;
  graceMs: number;
}>;

export type QueueManagerCleanQueueMutation = { queueManagerCleanQueue: boolean };

export type QueueManagerEmptyQueueMutationVariables = Exact<{
  queueName: string;
}>;

export type QueueManagerEmptyQueueMutation = { queueManagerEmptyQueue: boolean };

export type QueueManagerObliterateQueueMutationVariables = Exact<{
  queueName: string;
}>;

export type QueueManagerObliterateQueueMutation = { queueManagerObliterateQueue: boolean };

export type QueueManagerGetQueueLoadQueryVariables = Exact<{ [key: string]: never }>;

export type QueueManagerGetQueueLoadQuery = {
  overview: {
    queues: Array<{
      queueName: string;
      measuredAt: string | null;
      occupancy: number | null;
      state: Types.QueueManagerQueueLoadState | null;
      pending: number;
      isPendingGrowing: boolean;
      timeToDrainMs: number | null;
      slots: number;
      hasPossibleRetentionLoss: boolean;
    }>;
    worst: {
      queueName: string;
      measuredAt: string | null;
      occupancy: number | null;
      state: Types.QueueManagerQueueLoadState | null;
      pending: number;
      isPendingGrowing: boolean;
      timeToDrainMs: number | null;
      slots: number;
      hasPossibleRetentionLoss: boolean;
    } | null;
  };
};

export type QueueManagerGetQueueLoadHistoryQueryVariables = Exact<{
  range: Types.QueueManagerQueueLoadHistoryRange;
}>;

export type QueueManagerGetQueueLoadHistoryQuery = {
  history: Array<{ queueName: string; points: Array<{ at: string; occupancy: number | null }> }>;
};

export type ReportingExecuteReportMutationVariables = Exact<{
  payload: Types.ReportingExecuteReportInput;
}>;

export type ReportingExecuteReportMutation = {
  reportingExecuteReportReport: {
    rows: any;
    tooLarge: boolean | null;
    columns: Array<{
      key: string;
      type: string;
      label: string | null;
      unit: string | null;
      display: any;
    }>;
    meta: { total: number | null; mode: string };
  };
};

export type ReportingGetCatalogQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingGetCatalogQuery = {
  reportingGetReportingCatalogReport: Array<{
    id: string;
    definitionKey: string;
    name: string;
    description: string | null;
    owner: string | null;
    updateFrequency: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    isSystem: boolean;
    visibility: string | null;
    resultMode: Types.ReportingReportResultModeEnum;
    category: { id: string; name: string; color: string } | null;
    favorites: Array<{ id: string } | null> | null;
    filterDescriptors: Array<{
      id: string;
      label: string;
      widget: Types.ReportingReportFilterWidgetEnum;
      operators: Array<Types.ReportingReportFilterOperatorEnum>;
    }>;
  } | null>;
};

export type ReportingToggleReportFavoriteMutationVariables = Exact<{
  payload: Types.ReportingUpdateReportByIdInput;
}>;

export type ReportingToggleReportFavoriteMutation = {
  reportingToggleReportFavoriteReport: boolean;
};

export type ReportingReportCategoryFieldsFragment = {
  rowId: number;
  name: string;
  color: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ReportingPaginateReportCategoriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingPaginateReportCategoriesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ReportingGetReportCategoriesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingGetReportCategoriesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ReportingFindReportCategoryByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingFindReportCategoryByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ReportingFindReportCategoryQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingFindReportCategoryQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ReportingCreateReportCategoryMutationVariables = Exact<{
  payload: Types.ReportingCreateReportCategoryInput;
}>;

export type ReportingCreateReportCategoryMutation = {
  reportingCreateReportCategory: {
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ReportingUpdateReportCategoryByIdMutationVariables = Exact<{
  payload: Types.ReportingUpdateReportCategoryByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingUpdateReportCategoryByIdMutation = {
  reportingUpdateReportCategoryById: {
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ReportingUpdateReportCategoriesMutationVariables = Exact<{
  payload: Types.ReportingUpdateReportCategoriesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingUpdateReportCategoriesMutation = {
  reportingUpdateReportCategories: Array<{
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ReportingDeleteReportCategoryByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingDeleteReportCategoryByIdMutation = {
  reportingDeleteReportCategoryById: {
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ReportingDeleteReportCategoriesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingDeleteReportCategoriesMutation = {
  reportingDeleteReportCategories: Array<{
    rowId: number;
    name: string;
    color: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ReportingReportFieldsFragment = {
  rowId: number;
  definitionKey: string;
  name: string;
  description: string | null;
  categoryId: string;
  owner: string | null;
  updateFrequency: string | null;
  selection: any;
  isSystem: boolean;
  accountId: string | null;
  visibility: string;
  tenantId: string | null;
  lastRunAt: string | null;
  lastRowCount: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  category: { id: string; rowId: number; name: string; color: string } | null;
  favorites: Array<{
    id: string;
    rowId: number;
    type: Types.IamAccountTypeEnum;
    code: string | null;
    email: string | null;
    username: string;
    isActive: boolean;
    tags: Array<string> | null;
    scopes: Array<string> | null;
    dApplicationCodes: Array<string>;
    dPermissions: any;
    dTenants: Array<string>;
    hasAddChildTenants: boolean;
    meta: any;
  } | null> | null;
};

export type ReportingPaginateReportsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingPaginateReportsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ReportingGetReportsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingGetReportsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    definitionKey: string;
    name: string;
    description: string | null;
    categoryId: string;
    owner: string | null;
    updateFrequency: string | null;
    selection: any;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    category: { id: string; rowId: number; name: string; color: string } | null;
    favorites: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null>;
};

export type ReportingFindReportByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingFindReportByIdQuery = {
  object: {
    id: string;
    rowId: number;
    definitionKey: string;
    name: string;
    description: string | null;
    categoryId: string;
    owner: string | null;
    updateFrequency: string | null;
    selection: any;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    category: { id: string; rowId: number; name: string; color: string } | null;
    favorites: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type ReportingFindReportQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingFindReportQuery = {
  object: {
    id: string;
    rowId: number;
    definitionKey: string;
    name: string;
    description: string | null;
    categoryId: string;
    owner: string | null;
    updateFrequency: string | null;
    selection: any;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    category: { id: string; rowId: number; name: string; color: string } | null;
    favorites: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type ReportingUpdateReportByIdMutationVariables = Exact<{
  payload: Types.ReportingUpdateReportByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingUpdateReportByIdMutation = {
  reportingUpdateReportById: {
    rowId: number;
    definitionKey: string;
    name: string;
    description: string | null;
    categoryId: string;
    owner: string | null;
    updateFrequency: string | null;
    selection: any;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    category: { id: string; rowId: number; name: string; color: string } | null;
    favorites: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type ReportingUpdateReportsMutationVariables = Exact<{
  payload: Types.ReportingUpdateReportsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingUpdateReportsMutation = {
  reportingUpdateReports: Array<{
    rowId: number;
    definitionKey: string;
    name: string;
    description: string | null;
    categoryId: string;
    owner: string | null;
    updateFrequency: string | null;
    selection: any;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    category: { id: string; rowId: number; name: string; color: string } | null;
    favorites: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null>;
};

export type ReportingDeleteReportByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingDeleteReportByIdMutation = {
  reportingDeleteReportById: {
    rowId: number;
    definitionKey: string;
    name: string;
    description: string | null;
    categoryId: string;
    owner: string | null;
    updateFrequency: string | null;
    selection: any;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    category: { id: string; rowId: number; name: string; color: string } | null;
    favorites: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null;
};

export type ReportingDeleteReportsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingDeleteReportsMutation = {
  reportingDeleteReports: Array<{
    rowId: number;
    definitionKey: string;
    name: string;
    description: string | null;
    categoryId: string;
    owner: string | null;
    updateFrequency: string | null;
    selection: any;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    createdAt: string | null;
    updatedAt: string | null;
    category: { id: string; rowId: number; name: string; color: string } | null;
    favorites: Array<{
      id: string;
      rowId: number;
      type: Types.IamAccountTypeEnum;
      code: string | null;
      email: string | null;
      username: string;
      isActive: boolean;
      tags: Array<string> | null;
      scopes: Array<string> | null;
      dApplicationCodes: Array<string>;
      dPermissions: any;
      dTenants: Array<string>;
      hasAddChildTenants: boolean;
      meta: any;
    } | null> | null;
  } | null>;
};

export type ReportingGetReportingCatalogReportQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingGetReportingCatalogReportQuery = {
  reportingGetReportingCatalogReport: Array<{
    id: string;
    definitionKey: string;
    name: string;
    description: string | null;
    owner: string | null;
    updateFrequency: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
    isSystem: boolean;
    visibility: string | null;
    resultMode: Types.ReportingReportResultModeEnum;
    category: { id: string; name: string; color: string } | null;
    favorites: Array<{ id: string } | null> | null;
    filterDescriptors: Array<{
      id: string;
      label: string;
      widget: Types.ReportingReportFilterWidgetEnum;
      operators: Array<Types.ReportingReportFilterOperatorEnum>;
    }>;
  } | null>;
};

export type ReportingToggleReportFavoriteReportMutationVariables = Exact<{
  payload: Types.ReportingUpdateReportByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ReportingToggleReportFavoriteReportMutation = {
  reportingToggleReportFavoriteReport: boolean;
};

export type SapIntegrationSapEventLogFieldsFragment = {
  rowId: number;
  eventId: string;
  type: string;
  time: string;
  source: string;
  payload: any;
  status: Types.SapIntegrationSapEventLogStatusEnum;
  attempts: number;
  lastAttemptAt: string | null;
  connectionId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SapIntegrationPaginateSapEventLogsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationPaginateSapEventLogsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type SapIntegrationGetSapEventLogsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationGetSapEventLogsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    eventId: string;
    type: string;
    time: string;
    source: string;
    payload: any;
    status: Types.SapIntegrationSapEventLogStatusEnum;
    attempts: number;
    lastAttemptAt: string | null;
    connectionId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationFindSapEventLogByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapEventLogByIdQuery = {
  object: {
    id: string;
    rowId: number;
    eventId: string;
    type: string;
    time: string;
    source: string;
    payload: any;
    status: Types.SapIntegrationSapEventLogStatusEnum;
    attempts: number;
    lastAttemptAt: string | null;
    connectionId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationFindSapEventLogQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapEventLogQuery = {
  object: {
    id: string;
    rowId: number;
    eventId: string;
    type: string;
    time: string;
    source: string;
    payload: any;
    status: Types.SapIntegrationSapEventLogStatusEnum;
    attempts: number;
    lastAttemptAt: string | null;
    connectionId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationDeleteSapEventLogByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapEventLogByIdMutation = {
  sapIntegrationDeleteSapEventLogById: {
    rowId: number;
    eventId: string;
    type: string;
    time: string;
    source: string;
    payload: any;
    status: Types.SapIntegrationSapEventLogStatusEnum;
    attempts: number;
    lastAttemptAt: string | null;
    connectionId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationDeleteSapEventLogsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapEventLogsMutation = {
  sapIntegrationDeleteSapEventLogs: Array<{
    rowId: number;
    eventId: string;
    type: string;
    time: string;
    source: string;
    payload: any;
    status: Types.SapIntegrationSapEventLogStatusEnum;
    attempts: number;
    lastAttemptAt: string | null;
    connectionId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationSapPullRecordFieldsFragment = {
  rowId: number;
  businessObjectCode: string;
  sapKey: string;
  payload: any;
  status: Types.SapIntegrationSapPullRecordStatusEnum;
  attempts: number;
  errorMessage: string | null;
  processedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SapIntegrationPaginateSapPullRecordsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationPaginateSapPullRecordsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type SapIntegrationGetSapPullRecordsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationGetSapPullRecordsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationFindSapPullRecordByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapPullRecordByIdQuery = {
  object: {
    id: string;
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationFindSapPullRecordQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapPullRecordQuery = {
  object: {
    id: string;
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationCreateSapPullRecordMutationVariables = Exact<{
  payload: Types.SapIntegrationCreateSapPullRecordInput;
}>;

export type SapIntegrationCreateSapPullRecordMutation = {
  sapIntegrationCreateSapPullRecord: {
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationCreateSapPullRecordsMutationVariables = Exact<{
  payload:
    | Array<Types.SapIntegrationCreateSapPullRecordInput | null | undefined>
    | Types.SapIntegrationCreateSapPullRecordInput;
}>;

export type SapIntegrationCreateSapPullRecordsMutation = {
  sapIntegrationCreateSapPullRecords: boolean;
};

export type SapIntegrationUpdateSapPullRecordByIdMutationVariables = Exact<{
  payload: Types.SapIntegrationUpdateSapPullRecordByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationUpdateSapPullRecordByIdMutation = {
  sapIntegrationUpdateSapPullRecordById: {
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationUpdateSapPullRecordsMutationVariables = Exact<{
  payload: Types.SapIntegrationUpdateSapPullRecordsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationUpdateSapPullRecordsMutation = {
  sapIntegrationUpdateSapPullRecords: Array<{
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationDeleteSapPullRecordByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapPullRecordByIdMutation = {
  sapIntegrationDeleteSapPullRecordById: {
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationDeleteSapPullRecordsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapPullRecordsMutation = {
  sapIntegrationDeleteSapPullRecords: Array<{
    rowId: number;
    businessObjectCode: string;
    sapKey: string;
    payload: any;
    status: Types.SapIntegrationSapPullRecordStatusEnum;
    attempts: number;
    errorMessage: string | null;
    processedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationSapPullSourceFieldsFragment = {
  rowId: number;
  businessObjectCode: string;
  service: string;
  entitySet: string;
  keyField: string;
  expand: string | null;
  select: string | null;
  creationDateField: string;
  creationTimeField: string;
  changeDateField: string;
  changeTimeField: string;
  pageSize: number;
  intervalMinutes: number;
  overlapSeconds: number;
  maxAttempts: number;
  retentionDays: number;
  isActive: boolean;
  watermarkDate: string | null;
  watermarkTime: string | null;
  creationWatermarkDate: string | null;
  creationWatermarkTime: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SapIntegrationPaginateSapPullSourcesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationPaginateSapPullSourcesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type SapIntegrationGetSapPullSourcesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationGetSapPullSourcesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationFindSapPullSourceByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapPullSourceByIdQuery = {
  object: {
    id: string;
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationFindSapPullSourceQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapPullSourceQuery = {
  object: {
    id: string;
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationCreateSapPullSourceMutationVariables = Exact<{
  payload: Types.SapIntegrationCreateSapPullSourceInput;
}>;

export type SapIntegrationCreateSapPullSourceMutation = {
  sapIntegrationCreateSapPullSource: {
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationUpdateSapPullSourceByIdMutationVariables = Exact<{
  payload: Types.SapIntegrationUpdateSapPullSourceByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationUpdateSapPullSourceByIdMutation = {
  sapIntegrationUpdateSapPullSourceById: {
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationUpdateSapPullSourcesMutationVariables = Exact<{
  payload: Types.SapIntegrationUpdateSapPullSourcesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationUpdateSapPullSourcesMutation = {
  sapIntegrationUpdateSapPullSources: Array<{
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationDeleteSapPullSourceByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapPullSourceByIdMutation = {
  sapIntegrationDeleteSapPullSourceById: {
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationDeleteSapPullSourcesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapPullSourcesMutation = {
  sapIntegrationDeleteSapPullSources: Array<{
    rowId: number;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string | null;
    select: string | null;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number;
    intervalMinutes: number;
    overlapSeconds: number;
    maxAttempts: number;
    retentionDays: number;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string | null;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationSapSyncErrorFieldsFragment = {
  rowId: number;
  source: Types.SapIntegrationSapSyncErrorSourceEnum;
  entityType: string;
  entityKey: string | null;
  stage: Types.SapIntegrationSapSyncErrorStageEnum;
  errorMessage: string;
  payload: any;
  eventId: string | null;
  connectionId: string | null;
  occurredAt: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SapIntegrationPaginateSapSyncErrorsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationPaginateSapSyncErrorsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type SapIntegrationGetSapSyncErrorsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationGetSapSyncErrorsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    source: Types.SapIntegrationSapSyncErrorSourceEnum;
    entityType: string;
    entityKey: string | null;
    stage: Types.SapIntegrationSapSyncErrorStageEnum;
    errorMessage: string;
    payload: any;
    eventId: string | null;
    connectionId: string | null;
    occurredAt: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationFindSapSyncErrorByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapSyncErrorByIdQuery = {
  object: {
    id: string;
    rowId: number;
    source: Types.SapIntegrationSapSyncErrorSourceEnum;
    entityType: string;
    entityKey: string | null;
    stage: Types.SapIntegrationSapSyncErrorStageEnum;
    errorMessage: string;
    payload: any;
    eventId: string | null;
    connectionId: string | null;
    occurredAt: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationFindSapSyncErrorQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapSyncErrorQuery = {
  object: {
    id: string;
    rowId: number;
    source: Types.SapIntegrationSapSyncErrorSourceEnum;
    entityType: string;
    entityKey: string | null;
    stage: Types.SapIntegrationSapSyncErrorStageEnum;
    errorMessage: string;
    payload: any;
    eventId: string | null;
    connectionId: string | null;
    occurredAt: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationDeleteSapSyncErrorByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapSyncErrorByIdMutation = {
  sapIntegrationDeleteSapSyncErrorById: {
    rowId: number;
    source: Types.SapIntegrationSapSyncErrorSourceEnum;
    entityType: string;
    entityKey: string | null;
    stage: Types.SapIntegrationSapSyncErrorStageEnum;
    errorMessage: string;
    payload: any;
    eventId: string | null;
    connectionId: string | null;
    occurredAt: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationDeleteSapSyncErrorsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapSyncErrorsMutation = {
  sapIntegrationDeleteSapSyncErrors: Array<{
    rowId: number;
    source: Types.SapIntegrationSapSyncErrorSourceEnum;
    entityType: string;
    entityKey: string | null;
    stage: Types.SapIntegrationSapSyncErrorStageEnum;
    errorMessage: string;
    payload: any;
    eventId: string | null;
    connectionId: string | null;
    occurredAt: string;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationSapSyncStateFieldsFragment = {
  rowId: number;
  connectionId: string | null;
  entityType: string;
  lastSyncAt: string | null;
  processedCount: number;
  failedCount: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SapIntegrationPaginateSapSyncStatesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationPaginateSapSyncStatesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type SapIntegrationGetSapSyncStatesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationGetSapSyncStatesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationFindSapSyncStateByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapSyncStateByIdQuery = {
  object: {
    id: string;
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationFindSapSyncStateQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationFindSapSyncStateQuery = {
  object: {
    id: string;
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationCreateSapSyncStateMutationVariables = Exact<{
  payload: Types.SapIntegrationCreateSapSyncStateInput;
}>;

export type SapIntegrationCreateSapSyncStateMutation = {
  sapIntegrationCreateSapSyncState: {
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationUpdateSapSyncStateByIdMutationVariables = Exact<{
  payload: Types.SapIntegrationUpdateSapSyncStateByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationUpdateSapSyncStateByIdMutation = {
  sapIntegrationUpdateSapSyncStateById: {
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationUpdateSapSyncStatesMutationVariables = Exact<{
  payload: Types.SapIntegrationUpdateSapSyncStatesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationUpdateSapSyncStatesMutation = {
  sapIntegrationUpdateSapSyncStates: Array<{
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type SapIntegrationDeleteSapSyncStateByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapSyncStateByIdMutation = {
  sapIntegrationDeleteSapSyncStateById: {
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type SapIntegrationDeleteSapSyncStatesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type SapIntegrationDeleteSapSyncStatesMutation = {
  sapIntegrationDeleteSapSyncStates: Array<{
    rowId: number;
    connectionId: string | null;
    entityType: string;
    lastSyncAt: string | null;
    processedCount: number;
    failedCount: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsAgentMajorForManagerFieldsFragment = {
  id: string;
  number: number;
  inputDefinition: any;
  comparators: any;
  state: Types.ToolsAgentMajorStateEnum | null;
  stateMessage: string | null;
  checkedAt: string | null;
  modelRetiresAt: string | null;
  modelWarning: string | null;
};

export type ToolsAgentVersionForManagerFieldsFragment = {
  id: string;
  majorId: string;
  minor: number;
  status: Types.ToolsAgentVersionStatusEnum;
  provider: string;
  model: string;
  effort: string;
  maxTokens: number;
  systemPrompt: string;
  messageTemplate: string;
  descriptions: any;
  updatedAt: string | null;
};

export type ToolsGetAgentMajorsForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentMajorsForManagerQuery = {
  toolsGetAgentMajors: Array<{
    id: string;
    number: number;
    inputDefinition: any;
    comparators: any;
    state: Types.ToolsAgentMajorStateEnum | null;
    stateMessage: string | null;
    checkedAt: string | null;
    modelRetiresAt: string | null;
    modelWarning: string | null;
  } | null>;
};

export type ToolsCheckStateAgentMajorForManagerMutationVariables = Exact<{
  id: string | number;
}>;

export type ToolsCheckStateAgentMajorForManagerMutation = {
  toolsCheckStateAgentMajor: {
    id: string;
    number: number;
    inputDefinition: any;
    comparators: any;
    state: Types.ToolsAgentMajorStateEnum | null;
    stateMessage: string | null;
    checkedAt: string | null;
    modelRetiresAt: string | null;
    modelWarning: string | null;
  };
};

export type ToolsGetAgentVersionsForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentVersionsForManagerQuery = {
  toolsGetAgentVersions: Array<{
    id: string;
    majorId: string;
    minor: number;
    status: Types.ToolsAgentVersionStatusEnum;
    provider: string;
    model: string;
    effort: string;
    maxTokens: number;
    systemPrompt: string;
    messageTemplate: string;
    descriptions: any;
    updatedAt: string | null;
  } | null>;
};

export type ToolsCreateDraftAgentVersionForManagerMutationVariables = Exact<{
  payload: Types.ToolsCreateDraftAgentVersionInput;
}>;

export type ToolsCreateDraftAgentVersionForManagerMutation = {
  toolsCreateDraftAgentVersion: {
    id: string;
    majorId: string;
    minor: number;
    status: Types.ToolsAgentVersionStatusEnum;
    provider: string;
    model: string;
    effort: string;
    maxTokens: number;
    systemPrompt: string;
    messageTemplate: string;
    descriptions: any;
    updatedAt: string | null;
  };
};

export type ToolsUpdateDraftAgentVersionForManagerMutationVariables = Exact<{
  payload: Types.ToolsUpdateDraftAgentVersionInput;
}>;

export type ToolsUpdateDraftAgentVersionForManagerMutation = {
  toolsUpdateDraftAgentVersion: boolean;
};

export type ToolsActivateAgentVersionForManagerMutationVariables = Exact<{
  payload: Types.ToolsActivateAgentVersionInput;
}>;

export type ToolsActivateAgentVersionForManagerMutation = { toolsActivateAgentVersion: boolean };

export type ToolsDeleteDraftAgentVersionForManagerMutationVariables = Exact<{
  id: string | number;
}>;

export type ToolsDeleteDraftAgentVersionForManagerMutation = {
  toolsDeleteDraftAgentVersion: boolean;
};

export type ToolsExportAgentVersionForManagerQueryVariables = Exact<{
  id: string | number;
}>;

export type ToolsExportAgentVersionForManagerQuery = {
  toolsExportAgentVersion: { fileName: string; content: string };
};

export type ToolsImportAgentVersionForManagerMutationVariables = Exact<{
  payload: Types.ToolsImportAgentVersionInput;
}>;

export type ToolsImportAgentVersionForManagerMutation = {
  toolsImportAgentVersion: {
    id: string;
    majorId: string;
    minor: number;
    status: Types.ToolsAgentVersionStatusEnum;
    provider: string;
    model: string;
    effort: string;
    maxTokens: number;
    systemPrompt: string;
    messageTemplate: string;
    descriptions: any;
    updatedAt: string | null;
  };
};

export type ToolsGetAgentActivationsForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentActivationsForManagerQuery = {
  toolsGetAgentActivations: Array<{
    id: string;
    accountUsername: string | null;
    reason: string | null;
    createdAt: string | null;
    version: { minor: number; major: { number: number } | null } | null;
    previousVersion: { minor: number; major: { number: number } | null } | null;
    batteryRun: { id: string; createdAt: string | null } | null;
  } | null>;
};

export type ToolsGetAgentCasesForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentCasesForManagerQuery = {
  toolsGetAgentCases: Array<{
    id: string;
    name: string;
    runId: string | null;
    createdAt: string | null;
  } | null>;
};

export type ToolsFindAgentCaseForManagerQueryVariables = Exact<{
  id?: string | number | null | undefined;
}>;

export type ToolsFindAgentCaseForManagerQuery = {
  toolsFindAgentCaseById: { id: string; input: any; startingData: any; expectedValues: any } | null;
};

export type ToolsDeleteAgentCaseForManagerMutationVariables = Exact<{
  id: string | number;
}>;

export type ToolsDeleteAgentCaseForManagerMutation = {
  toolsDeleteAgentCaseById: { id: string } | null;
};

export type ToolsLoadAgentCasesForManagerMutationVariables = Exact<{
  payload: Types.ToolsLoadAgentCaseInput;
}>;

export type ToolsLoadAgentCasesForManagerMutation = { toolsLoadAgentCase: boolean };

export type ToolsGetAgentCaseExpectationsForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentCaseExpectationsForManagerQuery = {
  toolsGetAgentCases: Array<{ id: string; name: string; expectedValues: any } | null>;
};

export type ToolsGetAgentBatteryRunsForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentBatteryRunsForManagerQuery = {
  toolsGetAgentBatteryRuns: Array<{
    id: string;
    candidateVersionId: string;
    activeVersionId: string | null;
    repetitions: number;
    status: Types.ToolsAgentBatteryRunStatusEnum;
    hasPassed: boolean | null;
    accountUsername: string | null;
    createdAt: string | null;
  } | null>;
};

export type ToolsStartAgentBatteryRunForManagerMutationVariables = Exact<{
  payload: Types.ToolsStartAgentBatteryRunInput;
}>;

export type ToolsStartAgentBatteryRunForManagerMutation = { toolsStartAgentBatteryRun: boolean };

export type ToolsGetAgentBatteryComparisonForManagerQueryVariables = Exact<{
  id: string | number;
}>;

export type ToolsGetAgentBatteryComparisonForManagerQuery = {
  toolsGetComparisonAgentBatteryResult: {
    comparedCases: number;
    errorCaseIds: Array<string>;
    differingCases: Array<{ agentCaseId: string; fields: Array<string> }>;
    fields: Array<{
      field: string;
      cases: number;
      candidateHits: number;
      activeHits: number | null;
      difference: number | null;
      isWorse: boolean;
      isUnstable: boolean;
    }>;
    versions: Array<{ versionId: string; inputTokens: number; outputTokens: number }>;
  };
};

export type ToolsGetAgentBatteryResultsForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentBatteryResultsForManagerQuery = {
  toolsGetAgentBatteryResults: Array<{
    id: string;
    agentCaseId: string;
    versionId: string;
    repetition: number;
    output: any;
    durationMs: number | null;
    error: string | null;
  } | null>;
};

export type ToolsGetAgentCorrectionsForManagerQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentCorrectionsForManagerQuery = {
  toolsGetAgentCorrections: Array<{
    id: string;
    runId: string;
    fieldPath: string;
    answeredValue: any;
    finalValue: any;
    status: Types.ToolsAgentCorrectionStatusEnum;
    createdAt: string | null;
  } | null>;
};

export type ToolsReviewAgentCorrectionForManagerMutationVariables = Exact<{
  payload: Types.ToolsReviewAgentCorrectionInput;
}>;

export type ToolsReviewAgentCorrectionForManagerMutation = { toolsReviewAgentCorrection: boolean };

export type ToolsAgentFieldsFragment = {
  rowId: number;
  code: string;
  boundedContext: string;
  threshold: number;
  monthlyTokenLimit: number | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateAgentsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateAgentsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetAgentsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAgentsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    boundedContext: string;
    threshold: number;
    monthlyTokenLimit: number | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindAgentByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAgentByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    boundedContext: string;
    threshold: number;
    monthlyTokenLimit: number | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindAgentQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAgentQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    boundedContext: string;
    threshold: number;
    monthlyTokenLimit: number | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsUpdateAgentByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateAgentByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateAgentByIdMutation = {
  toolsUpdateAgentById: {
    rowId: number;
    code: string;
    boundedContext: string;
    threshold: number;
    monthlyTokenLimit: number | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsGetUsageAgentQueryVariables = Exact<{
  id: string | number;
  from: string;
  to: string;
}>;

export type ToolsGetUsageAgentQuery = {
  toolsGetUsageAgent: {
    monthTokens: number;
    monthlyTokenLimit: number | null;
    isLimitReached: boolean;
    versions: Array<{
      versionId: string;
      version: string;
      runs: number;
      failures: number;
      medianDurationMs: number | null;
      p95DurationMs: number | null;
      inputTokens: number;
      outputTokens: number;
    }>;
  };
};

export type ToolsCreateAssistantCaseForConversationsMutationVariables = Exact<{
  payload: Types.ToolsCreateAssistantCaseInput;
}>;

export type ToolsCreateAssistantCaseForConversationsMutation = {
  toolsCreateAssistantCaseAssistantConversation: string;
};

export type ToolsAssistantConversationFieldsFragment = {
  rowId: number;
  accountId: string;
  accountUsername: string | null;
  conversationId: string;
  lang: string;
  question: string;
  answer: string;
  coverage: Types.ToolsAssistantConversationCoverageEnum;
  sentSectionIds: Array<string>;
  citedSectionIds: Array<string>;
  inputTokens: number;
  outputTokens: number;
  model: string | null;
  agentVersion: string | null;
  modelHosting: Types.ToolsAssistantConversationModelHostingEnum | null;
  estimatedCost: number | null;
  offeredActionIds: Array<string>;
  openedActionId: string | null;
  isTourCompleted: boolean;
  feedback: Types.ToolsAssistantConversationFeedbackEnum | null;
  feedbackReason: Types.ToolsAssistantConversationFeedbackReasonEnum | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateAssistantConversationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateAssistantConversationsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetAssistantConversationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAssistantConversationsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    accountId: string;
    accountUsername: string | null;
    conversationId: string;
    lang: string;
    question: string;
    answer: string;
    coverage: Types.ToolsAssistantConversationCoverageEnum;
    sentSectionIds: Array<string>;
    citedSectionIds: Array<string>;
    inputTokens: number;
    outputTokens: number;
    model: string | null;
    agentVersion: string | null;
    modelHosting: Types.ToolsAssistantConversationModelHostingEnum | null;
    estimatedCost: number | null;
    offeredActionIds: Array<string>;
    openedActionId: string | null;
    isTourCompleted: boolean;
    feedback: Types.ToolsAssistantConversationFeedbackEnum | null;
    feedbackReason: Types.ToolsAssistantConversationFeedbackReasonEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindAssistantConversationByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAssistantConversationByIdQuery = {
  object: {
    id: string;
    rowId: number;
    accountId: string;
    accountUsername: string | null;
    conversationId: string;
    lang: string;
    question: string;
    answer: string;
    coverage: Types.ToolsAssistantConversationCoverageEnum;
    sentSectionIds: Array<string>;
    citedSectionIds: Array<string>;
    inputTokens: number;
    outputTokens: number;
    model: string | null;
    agentVersion: string | null;
    modelHosting: Types.ToolsAssistantConversationModelHostingEnum | null;
    estimatedCost: number | null;
    offeredActionIds: Array<string>;
    openedActionId: string | null;
    isTourCompleted: boolean;
    feedback: Types.ToolsAssistantConversationFeedbackEnum | null;
    feedbackReason: Types.ToolsAssistantConversationFeedbackReasonEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindAssistantConversationQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAssistantConversationQuery = {
  object: {
    id: string;
    rowId: number;
    accountId: string;
    accountUsername: string | null;
    conversationId: string;
    lang: string;
    question: string;
    answer: string;
    coverage: Types.ToolsAssistantConversationCoverageEnum;
    sentSectionIds: Array<string>;
    citedSectionIds: Array<string>;
    inputTokens: number;
    outputTokens: number;
    model: string | null;
    agentVersion: string | null;
    modelHosting: Types.ToolsAssistantConversationModelHostingEnum | null;
    estimatedCost: number | null;
    offeredActionIds: Array<string>;
    openedActionId: string | null;
    isTourCompleted: boolean;
    feedback: Types.ToolsAssistantConversationFeedbackEnum | null;
    feedbackReason: Types.ToolsAssistantConversationFeedbackReasonEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsRateAssistantAnswerAssistantConversationMutationVariables = Exact<{
  payload: Types.ToolsRateAssistantAnswerInput;
}>;

export type ToolsRateAssistantAnswerAssistantConversationMutation = {
  toolsRateAssistantAnswerAssistantConversation: boolean;
};

export type ToolsReportAssistantActionAssistantConversationMutationVariables = Exact<{
  payload: Types.ToolsReportAssistantActionInput;
}>;

export type ToolsReportAssistantActionAssistantConversationMutation = {
  toolsReportAssistantActionAssistantConversation: boolean;
};

export type ToolsAssistantUsagePolicyFieldsFragment = {
  rowId: number;
  roleId: string;
  monthlyTokenLimit: number;
  createdAt: string | null;
  updatedAt: string | null;
  role: {
    id: string;
    rowId: number;
    name: string;
    code: string | null;
    defaultRedirection: string | null;
    hasHiddenVerticalNavigation: boolean | null;
    isMaster: boolean;
  } | null;
};

export type ToolsPaginateAssistantUsagePoliciesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateAssistantUsagePoliciesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetAssistantUsagePoliciesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAssistantUsagePoliciesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type ToolsFindAssistantUsagePolicyByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAssistantUsagePolicyByIdQuery = {
  object: {
    id: string;
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type ToolsFindAssistantUsagePolicyQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAssistantUsagePolicyQuery = {
  object: {
    id: string;
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type ToolsCreateAssistantUsagePolicyMutationVariables = Exact<{
  payload: Types.ToolsCreateAssistantUsagePolicyInput;
}>;

export type ToolsCreateAssistantUsagePolicyMutation = {
  toolsCreateAssistantUsagePolicy: {
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type ToolsCreateAssistantUsagePoliciesMutationVariables = Exact<{
  payload:
    | Array<Types.ToolsCreateAssistantUsagePolicyInput | null | undefined>
    | Types.ToolsCreateAssistantUsagePolicyInput;
}>;

export type ToolsCreateAssistantUsagePoliciesMutation = {
  toolsCreateAssistantUsagePolicies: boolean;
};

export type ToolsUpdateAssistantUsagePolicyByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateAssistantUsagePolicyByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateAssistantUsagePolicyByIdMutation = {
  toolsUpdateAssistantUsagePolicyById: {
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type ToolsUpdateAssistantUsagePoliciesMutationVariables = Exact<{
  payload: Types.ToolsUpdateAssistantUsagePoliciesInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateAssistantUsagePoliciesMutation = {
  toolsUpdateAssistantUsagePolicies: Array<{
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type ToolsDeleteAssistantUsagePolicyByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteAssistantUsagePolicyByIdMutation = {
  toolsDeleteAssistantUsagePolicyById: {
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null;
};

export type ToolsDeleteAssistantUsagePoliciesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteAssistantUsagePoliciesMutation = {
  toolsDeleteAssistantUsagePolicies: Array<{
    rowId: number;
    roleId: string;
    monthlyTokenLimit: number;
    createdAt: string | null;
    updatedAt: string | null;
    role: {
      id: string;
      rowId: number;
      name: string;
      code: string | null;
      defaultRedirection: string | null;
      hasHiddenVerticalNavigation: boolean | null;
      isMaster: boolean;
    } | null;
  } | null>;
};

export type ToolsAssistantUsageFieldsFragment = {
  rowId: number;
  accountId: string;
  accountUsername: string | null;
  period: string;
  inputTokens: number;
  outputTokens: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateAssistantUsagesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateAssistantUsagesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetAssistantUsagesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetAssistantUsagesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    accountId: string;
    accountUsername: string | null;
    period: string;
    inputTokens: number;
    outputTokens: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindAssistantUsageByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAssistantUsageByIdQuery = {
  object: {
    id: string;
    rowId: number;
    accountId: string;
    accountUsername: string | null;
    period: string;
    inputTokens: number;
    outputTokens: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindAssistantUsageQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindAssistantUsageQuery = {
  object: {
    id: string;
    rowId: number;
    accountId: string;
    accountUsername: string | null;
    period: string;
    inputTokens: number;
    outputTokens: number;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsGetAssistantStatusAssistantUsageQueryVariables = Exact<{ [key: string]: never }>;

export type ToolsGetAssistantStatusAssistantUsageQuery = {
  toolsGetAssistantStatusAssistantUsage: {
    isAvailable: boolean;
    isPushToTalkEnabled: boolean;
    isHandsFreeEnabled: boolean;
  };
};

export type ToolsAskAssistantAssistantUsageMutationVariables = Exact<{
  payload: Types.ToolsAskAssistantInput;
}>;

export type ToolsAskAssistantAssistantUsageMutation = {
  toolsAskAssistantAssistantUsage: {
    turnId: string;
    answer: string;
    coverage: Types.ToolsAssistantConversationCoverageEnum;
    focusField: string | null;
    citations: Array<{ sectionId: string; chapterId: string; title: string }>;
    actions: Array<{
      actionId: string;
      label: string;
      route: string;
      kind: string;
      tourId: string | null;
      detailMode: string | null;
      prefill: Array<{ field: string; value: string }>;
    }>;
    formWrites: Array<{ field: string; value: string }>;
  };
};

export type ToolsCustomFieldDefinitionFieldsFragment = {
  rowId: number;
  key: string;
  groupId: string;
  labelI18n: any;
  type: Types.ToolsCustomFieldDefinitionTypeEnum;
  scale: number | null;
  required: boolean;
  searchable: boolean;
  filterable: boolean;
  sort: number | null;
  classes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  translatedLocales: Array<string> | null;
  group: {
    id: string;
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type ToolsPaginateCustomFieldDefinitionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateCustomFieldDefinitionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetCustomFieldDefinitionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetCustomFieldDefinitionsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    key: string;
    groupId: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    group: {
      id: string;
      rowId: number;
      code: string;
      labelI18n: any;
      sort: number | null;
      icon: string | null;
      isTab: boolean;
      headerClasses: string | null;
      entityTypes: Array<string> | null;
      translatedLocales: Array<string> | null;
    } | null;
  } | null>;
};

export type ToolsFindCustomFieldDefinitionByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldDefinitionByIdQuery = {
  object: {
    id: string;
    rowId: number;
    key: string;
    groupId: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    group: {
      id: string;
      rowId: number;
      code: string;
      labelI18n: any;
      sort: number | null;
      icon: string | null;
      isTab: boolean;
      headerClasses: string | null;
      entityTypes: Array<string> | null;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsFindCustomFieldDefinitionQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldDefinitionQuery = {
  object: {
    id: string;
    rowId: number;
    key: string;
    groupId: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    group: {
      id: string;
      rowId: number;
      code: string;
      labelI18n: any;
      sort: number | null;
      icon: string | null;
      isTab: boolean;
      headerClasses: string | null;
      entityTypes: Array<string> | null;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsCreateCustomFieldDefinitionMutationVariables = Exact<{
  payload: Types.ToolsCreateCustomFieldDefinitionInput;
}>;

export type ToolsCreateCustomFieldDefinitionMutation = {
  toolsCreateCustomFieldDefinition: {
    rowId: number;
    key: string;
    groupId: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    group: {
      id: string;
      rowId: number;
      code: string;
      labelI18n: any;
      sort: number | null;
      icon: string | null;
      isTab: boolean;
      headerClasses: string | null;
      entityTypes: Array<string> | null;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsCreateCustomFieldDefinitionsMutationVariables = Exact<{
  payload:
    | Array<Types.ToolsCreateCustomFieldDefinitionInput | null | undefined>
    | Types.ToolsCreateCustomFieldDefinitionInput;
}>;

export type ToolsCreateCustomFieldDefinitionsMutation = {
  toolsCreateCustomFieldDefinitions: boolean;
};

export type ToolsUpdateCustomFieldDefinitionByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateCustomFieldDefinitionByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateCustomFieldDefinitionByIdMutation = {
  toolsUpdateCustomFieldDefinitionById: {
    rowId: number;
    key: string;
    groupId: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    group: {
      id: string;
      rowId: number;
      code: string;
      labelI18n: any;
      sort: number | null;
      icon: string | null;
      isTab: boolean;
      headerClasses: string | null;
      entityTypes: Array<string> | null;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsDeleteCustomFieldDefinitionByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldDefinitionByIdMutation = {
  toolsDeleteCustomFieldDefinitionById: {
    rowId: number;
    key: string;
    groupId: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    group: {
      id: string;
      rowId: number;
      code: string;
      labelI18n: any;
      sort: number | null;
      icon: string | null;
      isTab: boolean;
      headerClasses: string | null;
      entityTypes: Array<string> | null;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsDeleteCustomFieldDefinitionsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldDefinitionsMutation = {
  toolsDeleteCustomFieldDefinitions: Array<{
    rowId: number;
    key: string;
    groupId: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    group: {
      id: string;
      rowId: number;
      code: string;
      labelI18n: any;
      sort: number | null;
      icon: string | null;
      isTab: boolean;
      headerClasses: string | null;
      entityTypes: Array<string> | null;
      translatedLocales: Array<string> | null;
    } | null;
  } | null>;
};

export type ToolsCustomFieldEntityFieldsFragment = {
  rowId: number;
  entityType: string;
  label: string | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateCustomFieldEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateCustomFieldEntitiesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetCustomFieldEntitiesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetCustomFieldEntitiesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    entityType: string;
    label: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindCustomFieldEntityByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldEntityByIdQuery = {
  object: {
    id: string;
    rowId: number;
    entityType: string;
    label: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindCustomFieldEntityQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldEntityQuery = {
  object: {
    id: string;
    rowId: number;
    entityType: string;
    label: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsCreateCustomFieldEntityMutationVariables = Exact<{
  payload: Types.ToolsCreateCustomFieldEntityInput;
}>;

export type ToolsCreateCustomFieldEntityMutation = {
  toolsCreateCustomFieldEntity: {
    rowId: number;
    entityType: string;
    label: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsCreateCustomFieldEntitiesMutationVariables = Exact<{
  payload:
    | Array<Types.ToolsCreateCustomFieldEntityInput | null | undefined>
    | Types.ToolsCreateCustomFieldEntityInput;
}>;

export type ToolsCreateCustomFieldEntitiesMutation = { toolsCreateCustomFieldEntities: boolean };

export type ToolsUpdateCustomFieldEntityByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateCustomFieldEntityByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateCustomFieldEntityByIdMutation = {
  toolsUpdateCustomFieldEntityById: {
    rowId: number;
    entityType: string;
    label: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteCustomFieldEntityByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldEntityByIdMutation = {
  toolsDeleteCustomFieldEntityById: {
    rowId: number;
    entityType: string;
    label: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteCustomFieldEntitiesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldEntitiesMutation = {
  toolsDeleteCustomFieldEntities: Array<{
    rowId: number;
    entityType: string;
    label: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsCustomFieldGroupFieldsFragment = {
  rowId: number;
  code: string;
  labelI18n: any;
  sort: number | null;
  icon: string | null;
  isTab: boolean;
  headerClasses: string | null;
  entityTypes: Array<string> | null;
  createdAt: string | null;
  updatedAt: string | null;
  translatedLocales: Array<string> | null;
};

export type ToolsPaginateCustomFieldGroupsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateCustomFieldGroupsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetCustomFieldGroupsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetCustomFieldGroupsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
  } | null>;
};

export type ToolsFindCustomFieldGroupByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldGroupByIdQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type ToolsFindCustomFieldGroupQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldGroupQuery = {
  object: {
    id: string;
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type ToolsCreateCustomFieldGroupMutationVariables = Exact<{
  payload: Types.ToolsCreateCustomFieldGroupInput;
}>;

export type ToolsCreateCustomFieldGroupMutation = {
  toolsCreateCustomFieldGroup: {
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type ToolsCreateCustomFieldGroupsMutationVariables = Exact<{
  payload:
    | Array<Types.ToolsCreateCustomFieldGroupInput | null | undefined>
    | Types.ToolsCreateCustomFieldGroupInput;
}>;

export type ToolsCreateCustomFieldGroupsMutation = { toolsCreateCustomFieldGroups: boolean };

export type ToolsUpdateCustomFieldGroupByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateCustomFieldGroupByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateCustomFieldGroupByIdMutation = {
  toolsUpdateCustomFieldGroupById: {
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type ToolsDeleteCustomFieldGroupByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldGroupByIdMutation = {
  toolsDeleteCustomFieldGroupById: {
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
  } | null;
};

export type ToolsDeleteCustomFieldGroupsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldGroupsMutation = {
  toolsDeleteCustomFieldGroups: Array<{
    rowId: number;
    code: string;
    labelI18n: any;
    sort: number | null;
    icon: string | null;
    isTab: boolean;
    headerClasses: string | null;
    entityTypes: Array<string> | null;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
  } | null>;
};

export type ToolsCustomFieldOptionFieldsFragment = {
  rowId: number;
  definitionId: string;
  code: string;
  labelI18n: any;
  createdAt: string | null;
  updatedAt: string | null;
  translatedLocales: Array<string> | null;
  definition: {
    id: string;
    rowId: number;
    key: string;
    labelI18n: any;
    type: Types.ToolsCustomFieldDefinitionTypeEnum;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    translatedLocales: Array<string> | null;
  } | null;
};

export type ToolsPaginateCustomFieldOptionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateCustomFieldOptionsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetCustomFieldOptionsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetCustomFieldOptionsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    definitionId: string;
    code: string;
    labelI18n: any;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    definition: {
      id: string;
      rowId: number;
      key: string;
      labelI18n: any;
      type: Types.ToolsCustomFieldDefinitionTypeEnum;
      scale: number | null;
      required: boolean;
      searchable: boolean;
      filterable: boolean;
      translatedLocales: Array<string> | null;
    } | null;
  } | null>;
};

export type ToolsFindCustomFieldOptionByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldOptionByIdQuery = {
  object: {
    id: string;
    rowId: number;
    definitionId: string;
    code: string;
    labelI18n: any;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    definition: {
      id: string;
      rowId: number;
      key: string;
      labelI18n: any;
      type: Types.ToolsCustomFieldDefinitionTypeEnum;
      scale: number | null;
      required: boolean;
      searchable: boolean;
      filterable: boolean;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsFindCustomFieldOptionQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindCustomFieldOptionQuery = {
  object: {
    id: string;
    rowId: number;
    definitionId: string;
    code: string;
    labelI18n: any;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    definition: {
      id: string;
      rowId: number;
      key: string;
      labelI18n: any;
      type: Types.ToolsCustomFieldDefinitionTypeEnum;
      scale: number | null;
      required: boolean;
      searchable: boolean;
      filterable: boolean;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsCreateCustomFieldOptionMutationVariables = Exact<{
  payload: Types.ToolsCreateCustomFieldOptionInput;
}>;

export type ToolsCreateCustomFieldOptionMutation = {
  toolsCreateCustomFieldOption: {
    rowId: number;
    definitionId: string;
    code: string;
    labelI18n: any;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    definition: {
      id: string;
      rowId: number;
      key: string;
      labelI18n: any;
      type: Types.ToolsCustomFieldDefinitionTypeEnum;
      scale: number | null;
      required: boolean;
      searchable: boolean;
      filterable: boolean;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsCreateCustomFieldOptionsMutationVariables = Exact<{
  payload:
    | Array<Types.ToolsCreateCustomFieldOptionInput | null | undefined>
    | Types.ToolsCreateCustomFieldOptionInput;
}>;

export type ToolsCreateCustomFieldOptionsMutation = { toolsCreateCustomFieldOptions: boolean };

export type ToolsUpdateCustomFieldOptionByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateCustomFieldOptionByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateCustomFieldOptionByIdMutation = {
  toolsUpdateCustomFieldOptionById: {
    rowId: number;
    definitionId: string;
    code: string;
    labelI18n: any;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    definition: {
      id: string;
      rowId: number;
      key: string;
      labelI18n: any;
      type: Types.ToolsCustomFieldDefinitionTypeEnum;
      scale: number | null;
      required: boolean;
      searchable: boolean;
      filterable: boolean;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsDeleteCustomFieldOptionByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldOptionByIdMutation = {
  toolsDeleteCustomFieldOptionById: {
    rowId: number;
    definitionId: string;
    code: string;
    labelI18n: any;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    definition: {
      id: string;
      rowId: number;
      key: string;
      labelI18n: any;
      type: Types.ToolsCustomFieldDefinitionTypeEnum;
      scale: number | null;
      required: boolean;
      searchable: boolean;
      filterable: boolean;
      translatedLocales: Array<string> | null;
    } | null;
  } | null;
};

export type ToolsDeleteCustomFieldOptionsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteCustomFieldOptionsMutation = {
  toolsDeleteCustomFieldOptions: Array<{
    rowId: number;
    definitionId: string;
    code: string;
    labelI18n: any;
    createdAt: string | null;
    updatedAt: string | null;
    translatedLocales: Array<string> | null;
    definition: {
      id: string;
      rowId: number;
      key: string;
      labelI18n: any;
      type: Types.ToolsCustomFieldDefinitionTypeEnum;
      scale: number | null;
      required: boolean;
      searchable: boolean;
      filterable: boolean;
      translatedLocales: Array<string> | null;
    } | null;
  } | null>;
};

export type ToolsFileStorageFieldsFragment = {
  rowId: number;
  name: string;
  provider: Types.ToolsFileStorageProviderEnum;
  status: Types.ToolsFileStorageStatusEnum;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateFileStoragesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateFileStoragesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetFileStoragesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetFileStoragesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindFileStorageByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindFileStorageByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindFileStorageQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindFileStorageQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsCreateFileStorageMutationVariables = Exact<{
  payload: Types.ToolsCreateFileStorageInput;
}>;

export type ToolsCreateFileStorageMutation = {
  toolsCreateFileStorage: {
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsUpdateFileStorageByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateFileStorageByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateFileStorageByIdMutation = {
  toolsUpdateFileStorageById: {
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteFileStorageByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteFileStorageByIdMutation = {
  toolsDeleteFileStorageById: {
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteFileStoragesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteFileStoragesMutation = {
  toolsDeleteFileStorages: Array<{
    rowId: number;
    name: string;
    provider: Types.ToolsFileStorageProviderEnum;
    status: Types.ToolsFileStorageStatusEnum;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsGetSecretTemplateFileStorageQueryVariables = Exact<{
  provider: string;
}>;

export type ToolsGetSecretTemplateFileStorageQuery = {
  toolsGetSecretTemplateFileStorage: { template: string };
};

export type ToolsTestConnectionFileStorageMutationVariables = Exact<{
  payload: Types.ToolsTestConnectionFileStorageInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsTestConnectionFileStorageMutation = {
  toolsTestConnectionFileStorage: { success: boolean; errorCode: string | null };
};

export type ToolsTestUnsavedConnectionFileStorageMutationVariables = Exact<{
  payload: Types.ToolsTestUnsavedConnectionFileStorageInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsTestUnsavedConnectionFileStorageMutation = {
  toolsTestUnsavedConnectionFileStorage: { success: boolean; errorCode: string | null };
};

export type ToolsKeyValueFieldsFragment = {
  rowId: number;
  key: string;
  type: Types.ToolsKeyValueTypeEnum;
  value: string | null;
  isCached: boolean;
  isActive: boolean;
  description: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateKeyValuesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateKeyValuesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetKeyValuesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetKeyValuesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    key: string;
    type: Types.ToolsKeyValueTypeEnum;
    value: string | null;
    isCached: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindKeyValueByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindKeyValueByIdQuery = {
  object: {
    id: string;
    rowId: number;
    key: string;
    type: Types.ToolsKeyValueTypeEnum;
    value: string | null;
    isCached: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindKeyValueQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindKeyValueQuery = {
  object: {
    id: string;
    rowId: number;
    key: string;
    type: Types.ToolsKeyValueTypeEnum;
    value: string | null;
    isCached: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsCreateKeyValueMutationVariables = Exact<{
  payload: Types.ToolsCreateKeyValueInput;
}>;

export type ToolsCreateKeyValueMutation = {
  toolsCreateKeyValue: {
    rowId: number;
    key: string;
    type: Types.ToolsKeyValueTypeEnum;
    value: string | null;
    isCached: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsCreateKeyValuesMutationVariables = Exact<{
  payload:
    Array<Types.ToolsCreateKeyValueInput | null | undefined> | Types.ToolsCreateKeyValueInput;
}>;

export type ToolsCreateKeyValuesMutation = { toolsCreateKeyValues: boolean };

export type ToolsUpdateKeyValueByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateKeyValueByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateKeyValueByIdMutation = {
  toolsUpdateKeyValueById: {
    rowId: number;
    key: string;
    type: Types.ToolsKeyValueTypeEnum;
    value: string | null;
    isCached: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteKeyValueByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteKeyValueByIdMutation = {
  toolsDeleteKeyValueById: {
    rowId: number;
    key: string;
    type: Types.ToolsKeyValueTypeEnum;
    value: string | null;
    isCached: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteKeyValuesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteKeyValuesMutation = {
  toolsDeleteKeyValues: Array<{
    rowId: number;
    key: string;
    type: Types.ToolsKeyValueTypeEnum;
    value: string | null;
    isCached: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsMailboxFieldsFragment = {
  rowId: number;
  name: string;
  address: string;
  senderName: string | null;
  inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
  inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
  outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
  outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateMailboxesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateMailboxesQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetMailboxesQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetMailboxesQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    name: string;
    address: string;
    senderName: string | null;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindMailboxByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindMailboxByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    address: string;
    senderName: string | null;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindMailboxQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindMailboxQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    address: string;
    senderName: string | null;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsCreateMailboxMutationVariables = Exact<{
  payload: Types.ToolsCreateMailboxInput;
}>;

export type ToolsCreateMailboxMutation = {
  toolsCreateMailbox: {
    rowId: number;
    name: string;
    address: string;
    senderName: string | null;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsUpdateMailboxByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateMailboxByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateMailboxByIdMutation = {
  toolsUpdateMailboxById: {
    rowId: number;
    name: string;
    address: string;
    senderName: string | null;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteMailboxByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteMailboxByIdMutation = {
  toolsDeleteMailboxById: {
    rowId: number;
    name: string;
    address: string;
    senderName: string | null;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteMailboxesMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteMailboxesMutation = {
  toolsDeleteMailboxes: Array<{
    rowId: number;
    name: string;
    address: string;
    senderName: string | null;
    inboundProvider: Types.ToolsMailboxInboundProviderEnum | null;
    inboundStatus: Types.ToolsMailboxInboundStatusEnum | null;
    outboundProvider: Types.ToolsMailboxOutboundProviderEnum | null;
    outboundStatus: Types.ToolsMailboxOutboundStatusEnum | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsGetSecretTemplateMailboxQueryVariables = Exact<{
  direction: Types.ToolsMailboxDirectionEnum;
  provider: string;
}>;

export type ToolsGetSecretTemplateMailboxQuery = {
  toolsGetSecretTemplateMailbox: { template: string };
};

export type ToolsTestInboundConnectionMailboxMutationVariables = Exact<{
  payload: Types.ToolsTestInboundConnectionMailboxInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsTestInboundConnectionMailboxMutation = {
  toolsTestInboundConnectionMailbox: { success: boolean; errorCode: string | null };
};

export type ToolsTestOutboundConnectionMailboxMutationVariables = Exact<{
  payload: Types.ToolsTestOutboundConnectionMailboxInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsTestOutboundConnectionMailboxMutation = {
  toolsTestOutboundConnectionMailbox: { success: boolean; errorCode: string | null };
};

export type ToolsTestUnsavedInboundConnectionMailboxMutationVariables = Exact<{
  payload: Types.ToolsTestUnsavedInboundConnectionMailboxInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsTestUnsavedInboundConnectionMailboxMutation = {
  toolsTestUnsavedInboundConnectionMailbox: { success: boolean; errorCode: string | null };
};

export type ToolsTestUnsavedOutboundConnectionMailboxMutationVariables = Exact<{
  payload: Types.ToolsTestUnsavedOutboundConnectionMailboxInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsTestUnsavedOutboundConnectionMailboxMutation = {
  toolsTestUnsavedOutboundConnectionMailbox: { success: boolean; errorCode: string | null };
};

export type ToolsMigrationFieldsFragment = {
  rowId: number;
  name: string;
  isActive: boolean;
  isExecuted: boolean;
  upScript: string | null;
  downScript: string | null;
  executionOrder: number | null;
  executedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateMigrationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateMigrationsQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetMigrationsQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetMigrationsQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    name: string;
    isActive: boolean;
    isExecuted: boolean;
    upScript: string | null;
    downScript: string | null;
    executionOrder: number | null;
    executedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindMigrationByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindMigrationByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    isActive: boolean;
    isExecuted: boolean;
    upScript: string | null;
    downScript: string | null;
    executionOrder: number | null;
    executedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindMigrationQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindMigrationQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    isActive: boolean;
    isExecuted: boolean;
    upScript: string | null;
    downScript: string | null;
    executionOrder: number | null;
    executedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsUpdateMigrationByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateMigrationByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateMigrationByIdMutation = {
  toolsUpdateMigrationById: {
    rowId: number;
    name: string;
    isActive: boolean;
    isExecuted: boolean;
    upScript: string | null;
    downScript: string | null;
    executionOrder: number | null;
    executedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsUpdateMigrationsMutationVariables = Exact<{
  payload: Types.ToolsUpdateMigrationsInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateMigrationsMutation = {
  toolsUpdateMigrations: Array<{
    rowId: number;
    name: string;
    isActive: boolean;
    isExecuted: boolean;
    upScript: string | null;
    downScript: string | null;
    executionOrder: number | null;
    executedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsDeleteMigrationByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteMigrationByIdMutation = {
  toolsDeleteMigrationById: {
    rowId: number;
    name: string;
    isActive: boolean;
    isExecuted: boolean;
    upScript: string | null;
    downScript: string | null;
    executionOrder: number | null;
    executedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteMigrationsMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteMigrationsMutation = {
  toolsDeleteMigrations: Array<{
    rowId: number;
    name: string;
    isActive: boolean;
    isExecuted: boolean;
    upScript: string | null;
    downScript: string | null;
    executionOrder: number | null;
    executedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsUpScriptMigrationMutationVariables = Exact<{
  payload: Types.ToolsUpdateMigrationByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpScriptMigrationMutation = { toolsUpScriptMigration: boolean };

export type ToolsDownScriptMigrationMutationVariables = Exact<{
  payload: Types.ToolsUpdateMigrationByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDownScriptMigrationMutation = { toolsDownScriptMigration: boolean };

export type ToolsRunScriptsMigrationMutationVariables = Exact<{
  payload: Types.ToolsUpdateMigrationByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsRunScriptsMigrationMutation = { toolsRunScriptsMigration: boolean };

export type ToolsProcedureFieldsFragment = {
  rowId: number;
  name: string;
  type: Types.ToolsProcedureTypeEnum;
  version: number;
  isActive: boolean;
  isExecuted: boolean;
  isUpdated: boolean;
  upScript: string | null;
  downScript: string | null;
  sort: number | null;
  hash: string | null;
  executedAt: string | null;
  checkedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsPaginateProceduresQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsPaginateProceduresQuery = {
  pagination: { total: number; rows: Array<any>; count: number };
};

export type ToolsGetProceduresQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsGetProceduresQuery = {
  objects: Array<{
    id: string;
    rowId: number;
    name: string;
    type: Types.ToolsProcedureTypeEnum;
    version: number;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string | null;
    downScript: string | null;
    sort: number | null;
    hash: string | null;
    executedAt: string | null;
    checkedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsFindProcedureByIdQueryVariables = Exact<{
  id?: string | number | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindProcedureByIdQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    type: Types.ToolsProcedureTypeEnum;
    version: number;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string | null;
    downScript: string | null;
    sort: number | null;
    hash: string | null;
    executedAt: string | null;
    checkedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsFindProcedureQueryVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsFindProcedureQuery = {
  object: {
    id: string;
    rowId: number;
    name: string;
    type: Types.ToolsProcedureTypeEnum;
    version: number;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string | null;
    downScript: string | null;
    sort: number | null;
    hash: string | null;
    executedAt: string | null;
    checkedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsUpdateProcedureByIdMutationVariables = Exact<{
  payload: Types.ToolsUpdateProcedureByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateProcedureByIdMutation = {
  toolsUpdateProcedureById: {
    rowId: number;
    name: string;
    type: Types.ToolsProcedureTypeEnum;
    version: number;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string | null;
    downScript: string | null;
    sort: number | null;
    hash: string | null;
    executedAt: string | null;
    checkedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsUpdateProceduresMutationVariables = Exact<{
  payload: Types.ToolsUpdateProceduresInput;
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpdateProceduresMutation = {
  toolsUpdateProcedures: Array<{
    rowId: number;
    name: string;
    type: Types.ToolsProcedureTypeEnum;
    version: number;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string | null;
    downScript: string | null;
    sort: number | null;
    hash: string | null;
    executedAt: string | null;
    checkedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsDeleteProcedureByIdMutationVariables = Exact<{
  id: string | number;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteProcedureByIdMutation = {
  toolsDeleteProcedureById: {
    rowId: number;
    name: string;
    type: Types.ToolsProcedureTypeEnum;
    version: number;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string | null;
    downScript: string | null;
    sort: number | null;
    hash: string | null;
    executedAt: string | null;
    checkedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ToolsDeleteProceduresMutationVariables = Exact<{
  query?: Types.QueryStatementInput | null | undefined;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDeleteProceduresMutation = {
  toolsDeleteProcedures: Array<{
    rowId: number;
    name: string;
    type: Types.ToolsProcedureTypeEnum;
    version: number;
    isActive: boolean;
    isExecuted: boolean;
    isUpdated: boolean;
    upScript: string | null;
    downScript: string | null;
    sort: number | null;
    hash: string | null;
    executedAt: string | null;
    checkedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsUpScriptProcedureMutationVariables = Exact<{
  payload: Types.ToolsUpdateProcedureByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsUpScriptProcedureMutation = { toolsUpScriptProcedure: boolean };

export type ToolsDownScriptProcedureMutationVariables = Exact<{
  payload: Types.ToolsUpdateProcedureByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsDownScriptProcedureMutation = { toolsDownScriptProcedure: boolean };

export type ToolsCheckScriptProcedureMutationVariables = Exact<{
  payload: Types.ToolsUpdateProcedureByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsCheckScriptProcedureMutation = { toolsCheckScriptProcedure: boolean };

export type ToolsRunScriptsProcedureMutationVariables = Exact<{
  payload: Types.ToolsUpdateProcedureByIdInput;
  constraint?: Types.QueryStatementInput | null | undefined;
}>;

export type ToolsRunScriptsProcedureMutation = { toolsRunScriptsProcedure: boolean };

export type ToolsTableViewFieldsFragment = {
  rowId: number;
  tableId: string;
  name: string;
  ownerAccountId: string | null;
  isShared: boolean;
  tenantId: string | null;
  isDefault: boolean;
  state: any;
  activeViewId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ToolsGetVisibleTableViewQueryVariables = Exact<{
  tableId: string;
}>;

export type ToolsGetVisibleTableViewQuery = {
  toolsGetVisibleTableView: Array<{
    id: string;
    rowId: number;
    tableId: string;
    name: string;
    ownerAccountId: string | null;
    isShared: boolean;
    tenantId: string | null;
    isDefault: boolean;
    state: any;
    activeViewId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null>;
};

export type ToolsCreateOwnTableViewMutationVariables = Exact<{
  payload: Types.ToolsCreateOwnTableViewInput;
}>;

export type ToolsCreateOwnTableViewMutation = {
  toolsCreateOwnTableView: {
    id: string;
    rowId: number;
    tableId: string;
    name: string;
    ownerAccountId: string | null;
    isShared: boolean;
    tenantId: string | null;
    isDefault: boolean;
    state: any;
    activeViewId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  };
};

export type ToolsUpdateOwnTableViewMutationVariables = Exact<{
  payload: Types.ToolsUpdateOwnTableViewInput;
}>;

export type ToolsUpdateOwnTableViewMutation = {
  toolsUpdateOwnTableView: {
    id: string;
    rowId: number;
    tableId: string;
    name: string;
    ownerAccountId: string | null;
    isShared: boolean;
    tenantId: string | null;
    isDefault: boolean;
    state: any;
    activeViewId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  };
};

export type ToolsDeleteOwnTableViewMutationVariables = Exact<{
  id: string | number;
}>;

export type ToolsDeleteOwnTableViewMutation = { toolsDeleteOwnTableView: boolean };

export type ToolsSetActiveTableViewMutationVariables = Exact<{
  payload: Types.ToolsSetActiveTableViewInput;
}>;

export type ToolsSetActiveTableViewMutation = {
  toolsSetActiveTableView: {
    id: string;
    rowId: number;
    tableId: string;
    name: string;
    ownerAccountId: string | null;
    isShared: boolean;
    tenantId: string | null;
    isDefault: boolean;
    state: any;
    activeViewId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  };
};
