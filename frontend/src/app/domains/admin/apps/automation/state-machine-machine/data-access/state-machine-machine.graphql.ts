/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindStateMachineMachineByIdQuery,
  type AutomationFindStateMachineMachineByIdQueryVariables,
  type AutomationFindStateMachineMachineQuery,
  type AutomationFindStateMachineMachineQueryVariables,
  type AutomationGetStateMachineMachinesQuery,
  type AutomationGetStateMachineMachinesQueryVariables,
  type AutomationPaginateStateMachineMachinesQuery,
  type AutomationPaginateStateMachineMachinesQueryVariables,
  type AutomationStateMachineMachineFieldsFragment,
  type AutomationUpdateStateMachineMachineByIdMutation,
  type AutomationUpdateStateMachineMachineByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationStateMachineMachineFields: TypedDocumentNode<
  AutomationStateMachineMachineFieldsFragment,
  unknown
> = gql`
  fragment AutomationStateMachineMachineFields on AutomationStateMachineMachine {
    rowId
    entityType
    field
    label
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateStateMachineMachinesQuery,
  AutomationPaginateStateMachineMachinesQueryVariables
> = gql`
  query AutomationPaginateStateMachineMachines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateStateMachineMachines(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetStateMachineMachinesQuery,
  AutomationGetStateMachineMachinesQueryVariables
> = gql`
  query AutomationGetStateMachineMachines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetStateMachineMachines(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineMachineFields
    }
  }
  ${automationStateMachineMachineFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindStateMachineMachineByIdQuery,
  AutomationFindStateMachineMachineByIdQueryVariables
> = gql`
  query AutomationFindStateMachineMachineById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindStateMachineMachineById(id: $id, constraint: $constraint) {
      id
      ...AutomationStateMachineMachineFields
    }
  }
  ${automationStateMachineMachineFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindStateMachineMachineQuery,
  AutomationFindStateMachineMachineQueryVariables
> = gql`
  query AutomationFindStateMachineMachine(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindStateMachineMachine(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineMachineFields
    }
  }
  ${automationStateMachineMachineFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateStateMachineMachineByIdMutation,
  AutomationUpdateStateMachineMachineByIdMutationVariables
> = gql`
  mutation AutomationUpdateStateMachineMachineById(
    $payload: AutomationUpdateStateMachineMachineByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateStateMachineMachineById(payload: $payload, constraint: $constraint) {
      ...AutomationStateMachineMachineFields
    }
  }
  ${automationStateMachineMachineFields}
`;
