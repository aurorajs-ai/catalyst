/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsFindStateMachineHistoryByIdQuery,
  type ToolsFindStateMachineHistoryByIdQueryVariables,
  type ToolsFindStateMachineHistoryQuery,
  type ToolsFindStateMachineHistoryQueryVariables,
  type ToolsGetStateMachineHistoriesQuery,
  type ToolsGetStateMachineHistoriesQueryVariables,
  type ToolsPaginateStateMachineHistoriesQuery,
  type ToolsPaginateStateMachineHistoriesQueryVariables,
  type ToolsStateMachineHistoryFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsStateMachineHistoryFields: TypedDocumentNode<
  ToolsStateMachineHistoryFieldsFragment,
  unknown
> = gql`
  fragment ToolsStateMachineHistoryFields on ToolsStateMachineHistory {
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
      name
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
      name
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
  ToolsPaginateStateMachineHistoriesQuery,
  ToolsPaginateStateMachineHistoriesQueryVariables
> = gql`
  query ToolsPaginateStateMachineHistories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateStateMachineHistories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetStateMachineHistoriesQuery,
  ToolsGetStateMachineHistoriesQueryVariables
> = gql`
  query ToolsGetStateMachineHistories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetStateMachineHistories(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineHistoryFields
    }
  }
  ${toolsStateMachineHistoryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindStateMachineHistoryByIdQuery,
  ToolsFindStateMachineHistoryByIdQueryVariables
> = gql`
  query ToolsFindStateMachineHistoryById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindStateMachineHistoryById(id: $id, constraint: $constraint) {
      id
      ...ToolsStateMachineHistoryFields
    }
  }
  ${toolsStateMachineHistoryFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindStateMachineHistoryQuery,
  ToolsFindStateMachineHistoryQueryVariables
> = gql`
  query ToolsFindStateMachineHistory(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindStateMachineHistory(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineHistoryFields
    }
  }
  ${toolsStateMachineHistoryFields}
`;
