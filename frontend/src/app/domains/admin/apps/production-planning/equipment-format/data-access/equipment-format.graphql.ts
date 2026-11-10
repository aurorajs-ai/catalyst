/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateEquipmentFormatMutation,
  type ProductionPlanningCreateEquipmentFormatMutationVariables,
  type ProductionPlanningDeleteEquipmentFormatByIdMutation,
  type ProductionPlanningDeleteEquipmentFormatByIdMutationVariables,
  type ProductionPlanningEquipmentFormatFieldsFragment,
  type ProductionPlanningFindEquipmentFormatByIdQuery,
  type ProductionPlanningFindEquipmentFormatByIdQueryVariables,
  type ProductionPlanningFindEquipmentFormatQuery,
  type ProductionPlanningFindEquipmentFormatQueryVariables,
  type ProductionPlanningGetEquipmentFormatsQuery,
  type ProductionPlanningGetEquipmentFormatsQueryVariables,
  type ProductionPlanningPaginateEquipmentFormatsQuery,
  type ProductionPlanningPaginateEquipmentFormatsQueryVariables,
  type ProductionPlanningUpdateEquipmentFormatByIdMutation,
  type ProductionPlanningUpdateEquipmentFormatByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningEquipmentFormatFields: TypedDocumentNode<
  ProductionPlanningEquipmentFormatFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningEquipmentFormatFields on ProductionPlanningEquipmentFormat {
    rowId
    name
    equipmentId
    equipment {
      id
      rowId
      name
      type
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateEquipmentFormatsQuery,
  ProductionPlanningPaginateEquipmentFormatsQueryVariables
> = gql`
  query ProductionPlanningPaginateEquipmentFormats(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateEquipmentFormats(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ProductionPlanningGetEquipmentFormatsQuery,
  ProductionPlanningGetEquipmentFormatsQueryVariables
> = gql`
  query ProductionPlanningGetEquipmentFormats(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetEquipmentFormats(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningEquipmentFormatFields
    }
  }
  ${productionPlanningEquipmentFormatFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindEquipmentFormatByIdQuery,
  ProductionPlanningFindEquipmentFormatByIdQueryVariables
> = gql`
  query ProductionPlanningFindEquipmentFormatById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindEquipmentFormatById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningEquipmentFormatFields
    }
  }
  ${productionPlanningEquipmentFormatFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindEquipmentFormatQuery,
  ProductionPlanningFindEquipmentFormatQueryVariables
> = gql`
  query ProductionPlanningFindEquipmentFormat(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipmentFormat(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningEquipmentFormatFields
    }
  }
  ${productionPlanningEquipmentFormatFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateEquipmentFormatMutation,
  ProductionPlanningCreateEquipmentFormatMutationVariables
> = gql`
  mutation ProductionPlanningCreateEquipmentFormat(
    $payload: ProductionPlanningCreateEquipmentFormatInput!
  ) {
    productionPlanningCreateEquipmentFormat(payload: $payload) {
      ...ProductionPlanningEquipmentFormatFields
    }
  }
  ${productionPlanningEquipmentFormatFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateEquipmentFormatByIdMutation,
  ProductionPlanningUpdateEquipmentFormatByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateEquipmentFormatById(
    $payload: ProductionPlanningUpdateEquipmentFormatByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentFormatById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningEquipmentFormatFields
    }
  }
  ${productionPlanningEquipmentFormatFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteEquipmentFormatByIdMutation,
  ProductionPlanningDeleteEquipmentFormatByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteEquipmentFormatById($id: ID!, $constraint: QueryStatementInput) {
    productionPlanningDeleteEquipmentFormatById(id: $id, constraint: $constraint) {
      ...ProductionPlanningEquipmentFormatFields
    }
  }
  ${productionPlanningEquipmentFormatFields}
`;
