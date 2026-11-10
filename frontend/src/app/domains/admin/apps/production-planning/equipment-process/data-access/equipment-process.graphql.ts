/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateEquipmentProcessMutation,
  type ProductionPlanningCreateEquipmentProcessMutationVariables,
  type ProductionPlanningCreateEquipmentsProcessesMutation,
  type ProductionPlanningCreateEquipmentsProcessesMutationVariables,
  type ProductionPlanningDeleteEquipmentProcessByIdMutation,
  type ProductionPlanningDeleteEquipmentProcessByIdMutationVariables,
  type ProductionPlanningDeleteEquipmentsProcessesMutation,
  type ProductionPlanningDeleteEquipmentsProcessesMutationVariables,
  type ProductionPlanningEquipmentProcessFieldsFragment,
  type ProductionPlanningFindEquipmentProcessByIdQuery,
  type ProductionPlanningFindEquipmentProcessByIdQueryVariables,
  type ProductionPlanningFindEquipmentProcessQuery,
  type ProductionPlanningFindEquipmentProcessQueryVariables,
  type ProductionPlanningGetEquipmentsProcessesQuery,
  type ProductionPlanningGetEquipmentsProcessesQueryVariables,
  type ProductionPlanningPaginateEquipmentsProcessesQuery,
  type ProductionPlanningPaginateEquipmentsProcessesQueryVariables,
  type ProductionPlanningUpdateEquipmentProcessByIdMutation,
  type ProductionPlanningUpdateEquipmentProcessByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningEquipmentProcessFields: TypedDocumentNode<
  ProductionPlanningEquipmentProcessFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningEquipmentProcessFields on ProductionPlanningEquipmentProcess {
    equipment {
      id
      rowId
      name
      type
    }
    process {
      id
      rowId
      name
      isWeightRequired
      isEquipmentRequired
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateEquipmentsProcessesQuery,
  ProductionPlanningPaginateEquipmentsProcessesQueryVariables
> = gql`
  query ProductionPlanningPaginateEquipmentsProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateEquipmentsProcesses(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ProductionPlanningGetEquipmentsProcessesQuery,
  ProductionPlanningGetEquipmentsProcessesQueryVariables
> = gql`
  query ProductionPlanningGetEquipmentsProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetEquipmentsProcesses(query: $query, constraint: $constraint) {
      equipmentId
      processId
      ...ProductionPlanningEquipmentProcessFields
    }
  }
  ${productionPlanningEquipmentProcessFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindEquipmentProcessByIdQuery,
  ProductionPlanningFindEquipmentProcessByIdQueryVariables
> = gql`
  query ProductionPlanningFindEquipmentProcessById(
    $equipmentId: ID
    $processId: ID
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipmentProcessById(
      equipmentId: $equipmentId
      processId: $processId
      constraint: $constraint
    ) {
      equipmentId
      processId
      ...ProductionPlanningEquipmentProcessFields
    }
  }
  ${productionPlanningEquipmentProcessFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindEquipmentProcessQuery,
  ProductionPlanningFindEquipmentProcessQueryVariables
> = gql`
  query ProductionPlanningFindEquipmentProcess(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipmentProcess(query: $query, constraint: $constraint) {
      equipmentId
      processId
      ...ProductionPlanningEquipmentProcessFields
    }
  }
  ${productionPlanningEquipmentProcessFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateEquipmentProcessMutation,
  ProductionPlanningCreateEquipmentProcessMutationVariables
> = gql`
  mutation ProductionPlanningCreateEquipmentProcess(
    $payload: ProductionPlanningCreateEquipmentProcessInput!
  ) {
    productionPlanningCreateEquipmentProcess(payload: $payload) {
      ...ProductionPlanningEquipmentProcessFields
    }
  }
  ${productionPlanningEquipmentProcessFields}
`;

export const insertMutation: TypedDocumentNode<
  ProductionPlanningCreateEquipmentsProcessesMutation,
  ProductionPlanningCreateEquipmentsProcessesMutationVariables
> = gql`
  mutation ProductionPlanningCreateEquipmentsProcesses(
    $payload: [ProductionPlanningCreateEquipmentProcessInput]!
  ) {
    productionPlanningCreateEquipmentsProcesses(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateEquipmentProcessByIdMutation,
  ProductionPlanningUpdateEquipmentProcessByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateEquipmentProcessById(
    $payload: ProductionPlanningUpdateEquipmentProcessByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentProcessById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningEquipmentProcessFields
    }
  }
  ${productionPlanningEquipmentProcessFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteEquipmentProcessByIdMutation,
  ProductionPlanningDeleteEquipmentProcessByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteEquipmentProcessById(
    $equipmentId: ID!
    $processId: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipmentProcessById(
      equipmentId: $equipmentId
      processId: $processId
      constraint: $constraint
    ) {
      ...ProductionPlanningEquipmentProcessFields
    }
  }
  ${productionPlanningEquipmentProcessFields}
`;

export const deleteMutation: TypedDocumentNode<
  ProductionPlanningDeleteEquipmentsProcessesMutation,
  ProductionPlanningDeleteEquipmentsProcessesMutationVariables
> = gql`
  mutation ProductionPlanningDeleteEquipmentsProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipmentsProcesses(query: $query, constraint: $constraint) {
      ...ProductionPlanningEquipmentProcessFields
    }
  }
  ${productionPlanningEquipmentProcessFields}
`;
