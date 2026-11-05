import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationDeleteRulesEngineDefinitionForPanelMutation,
  type AutomationDeleteRulesEngineDefinitionForPanelMutationVariables,
  type AutomationGetOptionsRulesEngineEntityQuery,
  type AutomationGetOptionsRulesEngineEntityQueryVariables,
  type AutomationGetRulesEngineDefinitionsForPanelQuery,
  type AutomationGetRulesEngineDefinitionsForPanelQueryVariables,
  type AutomationReorderRulesEngineDefinitionMutation,
  type AutomationReorderRulesEngineDefinitionMutationVariables,
  type AutomationReorderRulesEngineDefinitionRowMutation,
  type AutomationReorderRulesEngineDefinitionRowMutationVariables,
  type AutomationRulesEngineDefinitionPanelFieldsFragment,
  type AutomationSaveRulesEngineDefinitionMutation,
  type AutomationSaveRulesEngineDefinitionMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

/**
 * Hand-written on purpose: the four definition aggregates have no generated frontend (the panel is
 * their only screen). The catalog (fields, operators, action types, entities) is read through the
 * generated `getQuery` of each catalog module, not repeated here.
 */
export const automationRulesEngineDefinitionPanelFields: TypedDocumentNode<
  AutomationRulesEngineDefinitionPanelFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineDefinitionPanelFields on AutomationRulesEngineDefinition {
    id
    entityId
    name
    description
    sort
    columns {
      id
      kind
      sort
      fieldId
      operatorId
      actionTypeId
      allowedValues
    }
    rows {
      id
      sort
      isActive
      isStopsEvaluation
      cells {
        id
        columnId
        value
        values
        parameters
      }
    }
  }
`;

/**
 * The server eager-loads only the relations named in `constraint` (see the definitions loader in
 * the resolvers file): without them columns, rows and cells come back empty.
 */
export const getDefinitionsQuery: TypedDocumentNode<
  AutomationGetRulesEngineDefinitionsForPanelQuery,
  AutomationGetRulesEngineDefinitionsForPanelQueryVariables
> = gql`
  query AutomationGetRulesEngineDefinitionsForPanel(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineDefinitions(query: $query, constraint: $constraint) {
      ...AutomationRulesEngineDefinitionPanelFields
    }
  }
  ${automationRulesEngineDefinitionPanelFields}
`;

export const saveDefinitionMutation: TypedDocumentNode<
  AutomationSaveRulesEngineDefinitionMutation,
  AutomationSaveRulesEngineDefinitionMutationVariables
> = gql`
  mutation AutomationSaveRulesEngineDefinition(
    $payload: AutomationSaveRulesEngineDefinitionInput!
  ) {
    automationSaveRulesEngineDefinition(payload: $payload) {
      ...AutomationRulesEngineDefinitionPanelFields
    }
  }
  ${automationRulesEngineDefinitionPanelFields}
`;

export const deleteDefinitionMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineDefinitionForPanelMutation,
  AutomationDeleteRulesEngineDefinitionForPanelMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineDefinitionForPanel($id: ID!) {
    automationDeleteRulesEngineDefinitionById(id: $id) {
      id
    }
  }
`;

export const reorderDefinitionsMutation: TypedDocumentNode<
  AutomationReorderRulesEngineDefinitionMutation,
  AutomationReorderRulesEngineDefinitionMutationVariables
> = gql`
  mutation AutomationReorderRulesEngineDefinition(
    $payload: AutomationReorderRulesEngineDefinitionInput!
  ) {
    automationReorderRulesEngineDefinition(payload: $payload)
  }
`;

export const reorderDefinitionRowsMutation: TypedDocumentNode<
  AutomationReorderRulesEngineDefinitionRowMutation,
  AutomationReorderRulesEngineDefinitionRowMutationVariables
> = gql`
  mutation AutomationReorderRulesEngineDefinitionRow(
    $payload: AutomationReorderRulesEngineDefinitionRowInput!
  ) {
    automationReorderRulesEngineDefinitionRow(payload: $payload)
  }
`;

export const getOptionsQuery: TypedDocumentNode<
  AutomationGetOptionsRulesEngineEntityQuery,
  AutomationGetOptionsRulesEngineEntityQueryVariables
> = gql`
  query AutomationGetOptionsRulesEngineEntity(
    $payload: AutomationGetOptionsRulesEngineEntityInput!
  ) {
    automationGetOptionsRulesEngineEntity(payload: $payload) {
      code
      label
    }
  }
`;
