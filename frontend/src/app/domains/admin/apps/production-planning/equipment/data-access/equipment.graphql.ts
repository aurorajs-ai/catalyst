/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateEquipmentMutation,
  type ProductionPlanningCreateEquipmentMutationVariables,
  type ProductionPlanningDeleteEquipmentByIdMutation,
  type ProductionPlanningDeleteEquipmentByIdMutationVariables,
  type ProductionPlanningEquipmentFieldsFragment,
  type ProductionPlanningFindEquipmentByIdQuery,
  type ProductionPlanningFindEquipmentByIdQueryVariables,
  type ProductionPlanningFindEquipmentQuery,
  type ProductionPlanningFindEquipmentQueryVariables,
  type ProductionPlanningGetEquipmentsQuery,
  type ProductionPlanningGetEquipmentsQueryVariables,
  type ProductionPlanningPaginateEquipmentsQuery,
  type ProductionPlanningPaginateEquipmentsQueryVariables,
  type ProductionPlanningUpdateEquipmentByIdMutation,
  type ProductionPlanningUpdateEquipmentByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningEquipmentFields: TypedDocumentNode<
  ProductionPlanningEquipmentFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningEquipmentFields on ProductionPlanningEquipment {
    rowId
    name
    type
    processes {
      id
      rowId
      name
      isWeightRequired
      isEquipmentRequired
    }
    productionCenterId
    productionCenter {
      id
      rowId
      name
    }
    roomId
    room {
      id
      rowId
      name
    }
    # region AI customizations — feeds the equipment × format selector offer (design.md D10)
    equipmentFormats {
      id
      rowId
      name
    }
    # endregion
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateEquipmentsQuery,
  ProductionPlanningPaginateEquipmentsQueryVariables
> = gql`
  query ProductionPlanningPaginateEquipments(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateEquipments(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ProductionPlanningGetEquipmentsQuery,
  ProductionPlanningGetEquipmentsQueryVariables
> = gql`
  query ProductionPlanningGetEquipments(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetEquipments(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningEquipmentFields
    }
  }
  ${productionPlanningEquipmentFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindEquipmentByIdQuery,
  ProductionPlanningFindEquipmentByIdQueryVariables
> = gql`
  query ProductionPlanningFindEquipmentById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindEquipmentById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningEquipmentFields
    }
  }
  ${productionPlanningEquipmentFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindEquipmentQuery,
  ProductionPlanningFindEquipmentQueryVariables
> = gql`
  query ProductionPlanningFindEquipment(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipment(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningEquipmentFields
    }
  }
  ${productionPlanningEquipmentFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateEquipmentMutation,
  ProductionPlanningCreateEquipmentMutationVariables
> = gql`
  mutation ProductionPlanningCreateEquipment($payload: ProductionPlanningCreateEquipmentInput!) {
    productionPlanningCreateEquipment(payload: $payload) {
      ...ProductionPlanningEquipmentFields
    }
  }
  ${productionPlanningEquipmentFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateEquipmentByIdMutation,
  ProductionPlanningUpdateEquipmentByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateEquipmentById(
    $payload: ProductionPlanningUpdateEquipmentByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningEquipmentFields
    }
  }
  ${productionPlanningEquipmentFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteEquipmentByIdMutation,
  ProductionPlanningDeleteEquipmentByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteEquipmentById($id: ID!, $constraint: QueryStatementInput) {
    productionPlanningDeleteEquipmentById(id: $id, constraint: $constraint) {
      ...ProductionPlanningEquipmentFields
    }
  }
  ${productionPlanningEquipmentFields}
`;
