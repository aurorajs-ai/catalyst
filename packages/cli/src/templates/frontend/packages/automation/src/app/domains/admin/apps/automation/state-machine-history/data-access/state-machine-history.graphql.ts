/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindStateMachineHistoryByIdQuery,
  type AutomationFindStateMachineHistoryByIdQueryVariables,
  type AutomationFindStateMachineHistoryQuery,
  type AutomationFindStateMachineHistoryQueryVariables,
  type AutomationGetStateMachineHistoriesQuery,
  type AutomationGetStateMachineHistoriesQueryVariables,
  type AutomationPaginateStateMachineHistoriesQuery,
  type AutomationPaginateStateMachineHistoriesQueryVariables,
  type AutomationStateMachineHistoryFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationStateMachineHistoryFields: TypedDocumentNode<
  AutomationStateMachineHistoryFieldsFragment,
  unknown
> = gql`
  fragment AutomationStateMachineHistoryFields on AutomationStateMachineHistory {
    rowId
    machineId
    machine {
      id
      rowId
      entityType
      label
    }
    itemId
    fromStateId
    fromState {
      id
      rowId
      code
      nameI18n
      translatedLocales
      color
      isInitial
      isMinimum
      sort
    }
    toStateId
    toState {
      id
      rowId
      code
      nameI18n
      translatedLocales
      color
      isInitial
      isMinimum
      sort
    }
    accountId
    isAutomatic
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateStateMachineHistoriesQuery,
  AutomationPaginateStateMachineHistoriesQueryVariables
> = gql`
  query AutomationPaginateStateMachineHistories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateStateMachineHistories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetStateMachineHistoriesQuery,
  AutomationGetStateMachineHistoriesQueryVariables
> = gql`
  query AutomationGetStateMachineHistories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetStateMachineHistories(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineHistoryFields
    }
  }
  ${automationStateMachineHistoryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindStateMachineHistoryByIdQuery,
  AutomationFindStateMachineHistoryByIdQueryVariables
> = gql`
  query AutomationFindStateMachineHistoryById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindStateMachineHistoryById(id: $id, constraint: $constraint) {
      id
      ...AutomationStateMachineHistoryFields
    }
  }
  ${automationStateMachineHistoryFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindStateMachineHistoryQuery,
  AutomationFindStateMachineHistoryQueryVariables
> = gql`
  query AutomationFindStateMachineHistory(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindStateMachineHistory(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineHistoryFields
    }
  }
  ${automationStateMachineHistoryFields}
`;
