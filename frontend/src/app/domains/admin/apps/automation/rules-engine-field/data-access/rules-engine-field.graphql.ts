/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindRulesEngineFieldByIdQuery,
  type AutomationFindRulesEngineFieldByIdQueryVariables,
  type AutomationFindRulesEngineFieldQuery,
  type AutomationFindRulesEngineFieldQueryVariables,
  type AutomationGetRulesEngineFieldsQuery,
  type AutomationGetRulesEngineFieldsQueryVariables,
  type AutomationPaginateRulesEngineFieldsQuery,
  type AutomationPaginateRulesEngineFieldsQueryVariables,
  type AutomationRulesEngineFieldFieldsFragment,
  type AutomationUpdateRulesEngineFieldByIdMutation,
  type AutomationUpdateRulesEngineFieldByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineFieldFields: TypedDocumentNode<
  AutomationRulesEngineFieldFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineFieldFields on AutomationRulesEngineField {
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
    valueType
    isLine
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineFieldsQuery,
  AutomationPaginateRulesEngineFieldsQueryVariables
> = gql`
  query AutomationPaginateRulesEngineFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineFields(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineFieldsQuery,
  AutomationGetRulesEngineFieldsQueryVariables
> = gql`
  query AutomationGetRulesEngineFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineFields(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineFieldFields
    }
  }
  ${automationRulesEngineFieldFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineFieldByIdQuery,
  AutomationFindRulesEngineFieldByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineFieldById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineFieldById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineFieldFields
    }
  }
  ${automationRulesEngineFieldFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineFieldQuery,
  AutomationFindRulesEngineFieldQueryVariables
> = gql`
  query AutomationFindRulesEngineField(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineField(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineFieldFields
    }
  }
  ${automationRulesEngineFieldFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineFieldByIdMutation,
  AutomationUpdateRulesEngineFieldByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineFieldById(
    $payload: AutomationUpdateRulesEngineFieldByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineFieldById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineFieldFields
    }
  }
  ${automationRulesEngineFieldFields}
`;
