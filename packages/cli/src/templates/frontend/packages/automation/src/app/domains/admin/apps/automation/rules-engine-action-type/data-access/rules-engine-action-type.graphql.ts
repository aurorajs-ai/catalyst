/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindRulesEngineActionTypeByIdQuery,
  type AutomationFindRulesEngineActionTypeByIdQueryVariables,
  type AutomationFindRulesEngineActionTypeQuery,
  type AutomationFindRulesEngineActionTypeQueryVariables,
  type AutomationGetRulesEngineActionTypesQuery,
  type AutomationGetRulesEngineActionTypesQueryVariables,
  type AutomationPaginateRulesEngineActionTypesQuery,
  type AutomationPaginateRulesEngineActionTypesQueryVariables,
  type AutomationRulesEngineActionTypeFieldsFragment,
  type AutomationUpdateRulesEngineActionTypeByIdMutation,
  type AutomationUpdateRulesEngineActionTypeByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineActionTypeFields: TypedDocumentNode<
  AutomationRulesEngineActionTypeFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineActionTypeFields on AutomationRulesEngineActionType {
    rowId
    entityId
    entity {
      id
      rowId
      entityType
      label
    }
    code
    label
    parameters
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineActionTypesQuery,
  AutomationPaginateRulesEngineActionTypesQueryVariables
> = gql`
  query AutomationPaginateRulesEngineActionTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineActionTypes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineActionTypesQuery,
  AutomationGetRulesEngineActionTypesQueryVariables
> = gql`
  query AutomationGetRulesEngineActionTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineActionTypes(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineActionTypeFields
    }
  }
  ${automationRulesEngineActionTypeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineActionTypeByIdQuery,
  AutomationFindRulesEngineActionTypeByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineActionTypeById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineActionTypeById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineActionTypeFields
    }
  }
  ${automationRulesEngineActionTypeFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineActionTypeQuery,
  AutomationFindRulesEngineActionTypeQueryVariables
> = gql`
  query AutomationFindRulesEngineActionType(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineActionType(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineActionTypeFields
    }
  }
  ${automationRulesEngineActionTypeFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineActionTypeByIdMutation,
  AutomationUpdateRulesEngineActionTypeByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineActionTypeById(
    $payload: AutomationUpdateRulesEngineActionTypeByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineActionTypeById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineActionTypeFields
    }
  }
  ${automationRulesEngineActionTypeFields}
`;
