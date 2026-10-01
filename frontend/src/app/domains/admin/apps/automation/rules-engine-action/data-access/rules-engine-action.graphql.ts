/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateRulesEngineActionMutation,
  type AutomationCreateRulesEngineActionMutationVariables,
  type AutomationDeleteRulesEngineActionByIdMutation,
  type AutomationDeleteRulesEngineActionByIdMutationVariables,
  type AutomationFindRulesEngineActionByIdQuery,
  type AutomationFindRulesEngineActionByIdQueryVariables,
  type AutomationFindRulesEngineActionQuery,
  type AutomationFindRulesEngineActionQueryVariables,
  type AutomationGetRulesEngineActionsQuery,
  type AutomationGetRulesEngineActionsQueryVariables,
  type AutomationPaginateRulesEngineActionsQuery,
  type AutomationPaginateRulesEngineActionsQueryVariables,
  type AutomationRulesEngineActionFieldsFragment,
  type AutomationUpdateRulesEngineActionByIdMutation,
  type AutomationUpdateRulesEngineActionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineActionFields: TypedDocumentNode<
  AutomationRulesEngineActionFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineActionFields on AutomationRulesEngineAction {
    rowId
    ruleId
    rule {
      id
      rowId
      name
      priority
      isActive
    }
    actionTypeId
    actionType {
      id
      rowId
      code
      label
    }
    parameters
    sort
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineActionsQuery,
  AutomationPaginateRulesEngineActionsQueryVariables
> = gql`
  query AutomationPaginateRulesEngineActions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineActions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineActionsQuery,
  AutomationGetRulesEngineActionsQueryVariables
> = gql`
  query AutomationGetRulesEngineActions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineActions(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineActionFields
    }
  }
  ${automationRulesEngineActionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineActionByIdQuery,
  AutomationFindRulesEngineActionByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineActionById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineActionById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineActionFields
    }
  }
  ${automationRulesEngineActionFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineActionQuery,
  AutomationFindRulesEngineActionQueryVariables
> = gql`
  query AutomationFindRulesEngineAction(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineAction(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineActionFields
    }
  }
  ${automationRulesEngineActionFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateRulesEngineActionMutation,
  AutomationCreateRulesEngineActionMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineAction($payload: AutomationCreateRulesEngineActionInput!) {
    automationCreateRulesEngineAction(payload: $payload) {
      ...AutomationRulesEngineActionFields
    }
  }
  ${automationRulesEngineActionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineActionByIdMutation,
  AutomationUpdateRulesEngineActionByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineActionById(
    $payload: AutomationUpdateRulesEngineActionByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineActionById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineActionFields
    }
  }
  ${automationRulesEngineActionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineActionByIdMutation,
  AutomationDeleteRulesEngineActionByIdMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineActionById($id: ID!, $constraint: QueryStatementInput) {
    automationDeleteRulesEngineActionById(id: $id, constraint: $constraint) {
      ...AutomationRulesEngineActionFields
    }
  }
  ${automationRulesEngineActionFields}
`;
