/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateProcessesMutation,
  type ProductionPlanningCreateProcessesMutationVariables,
  type ProductionPlanningCreateProcessMutation,
  type ProductionPlanningCreateProcessMutationVariables,
  type ProductionPlanningDeleteProcessByIdMutation,
  type ProductionPlanningDeleteProcessByIdMutationVariables,
  type ProductionPlanningFindProcessByIdQuery,
  type ProductionPlanningFindProcessByIdQueryVariables,
  type ProductionPlanningFindProcessQuery,
  type ProductionPlanningFindProcessQueryVariables,
  type ProductionPlanningGetProcessesQuery,
  type ProductionPlanningGetProcessesQueryVariables,
  type ProductionPlanningPaginateProcessesQuery,
  type ProductionPlanningPaginateProcessesQueryVariables,
  type ProductionPlanningProcessFieldsFragment,
  type ProductionPlanningUpdateProcessByIdMutation,
  type ProductionPlanningUpdateProcessByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningProcessFields: TypedDocumentNode<
  ProductionPlanningProcessFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningProcessFields on ProductionPlanningProcess {
    rowId
    name
    isWeightRequired
    isEquipmentRequired
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateProcessesQuery,
  ProductionPlanningPaginateProcessesQueryVariables
> = gql`
  query ProductionPlanningPaginateProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProcesses(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ProductionPlanningGetProcessesQuery,
  ProductionPlanningGetProcessesQueryVariables
> = gql`
  query ProductionPlanningGetProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProcesses(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProcessFields
    }
  }
  ${productionPlanningProcessFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindProcessByIdQuery,
  ProductionPlanningFindProcessByIdQueryVariables
> = gql`
  query ProductionPlanningFindProcessById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProcessById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningProcessFields
    }
  }
  ${productionPlanningProcessFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindProcessQuery,
  ProductionPlanningFindProcessQueryVariables
> = gql`
  query ProductionPlanningFindProcess(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProcess(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProcessFields
    }
  }
  ${productionPlanningProcessFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateProcessMutation,
  ProductionPlanningCreateProcessMutationVariables
> = gql`
  mutation ProductionPlanningCreateProcess($payload: ProductionPlanningCreateProcessInput!) {
    productionPlanningCreateProcess(payload: $payload) {
      ...ProductionPlanningProcessFields
    }
  }
  ${productionPlanningProcessFields}
`;

export const insertMutation: TypedDocumentNode<
  ProductionPlanningCreateProcessesMutation,
  ProductionPlanningCreateProcessesMutationVariables
> = gql`
  mutation ProductionPlanningCreateProcesses($payload: [ProductionPlanningCreateProcessInput]!) {
    productionPlanningCreateProcesses(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateProcessByIdMutation,
  ProductionPlanningUpdateProcessByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateProcessById(
    $payload: ProductionPlanningUpdateProcessByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProcessById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningProcessFields
    }
  }
  ${productionPlanningProcessFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteProcessByIdMutation,
  ProductionPlanningDeleteProcessByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteProcessById($id: ID!, $constraint: QueryStatementInput) {
    productionPlanningDeleteProcessById(id: $id, constraint: $constraint) {
      ...ProductionPlanningProcessFields
    }
  }
  ${productionPlanningProcessFields}
`;
