/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsFindStateMachineMachineByIdQuery,
  type ToolsFindStateMachineMachineByIdQueryVariables,
  type ToolsFindStateMachineMachineQuery,
  type ToolsFindStateMachineMachineQueryVariables,
  type ToolsGetStateMachineMachinesQuery,
  type ToolsGetStateMachineMachinesQueryVariables,
  type ToolsPaginateStateMachineMachinesQuery,
  type ToolsPaginateStateMachineMachinesQueryVariables,
  type ToolsStateMachineMachineFieldsFragment,
  type ToolsUpdateStateMachineMachineByIdMutation,
  type ToolsUpdateStateMachineMachineByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsStateMachineMachineFields: TypedDocumentNode<
  ToolsStateMachineMachineFieldsFragment,
  unknown
> = gql`
  fragment ToolsStateMachineMachineFields on ToolsStateMachineMachine {
    rowId
    entityType
    label
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateStateMachineMachinesQuery,
  ToolsPaginateStateMachineMachinesQueryVariables
> = gql`
  query ToolsPaginateStateMachineMachines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateStateMachineMachines(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetStateMachineMachinesQuery,
  ToolsGetStateMachineMachinesQueryVariables
> = gql`
  query ToolsGetStateMachineMachines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetStateMachineMachines(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineMachineFields
    }
  }
  ${toolsStateMachineMachineFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindStateMachineMachineByIdQuery,
  ToolsFindStateMachineMachineByIdQueryVariables
> = gql`
  query ToolsFindStateMachineMachineById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindStateMachineMachineById(id: $id, constraint: $constraint) {
      id
      ...ToolsStateMachineMachineFields
    }
  }
  ${toolsStateMachineMachineFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindStateMachineMachineQuery,
  ToolsFindStateMachineMachineQueryVariables
> = gql`
  query ToolsFindStateMachineMachine(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindStateMachineMachine(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineMachineFields
    }
  }
  ${toolsStateMachineMachineFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateStateMachineMachineByIdMutation,
  ToolsUpdateStateMachineMachineByIdMutationVariables
> = gql`
  mutation ToolsUpdateStateMachineMachineById(
    $payload: ToolsUpdateStateMachineMachineByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateStateMachineMachineById(payload: $payload, constraint: $constraint) {
      ...ToolsStateMachineMachineFields
    }
  }
  ${toolsStateMachineMachineFields}
`;
