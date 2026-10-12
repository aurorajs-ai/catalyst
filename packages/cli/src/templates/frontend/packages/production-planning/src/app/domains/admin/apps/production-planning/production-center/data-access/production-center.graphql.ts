/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateProductionCenterMutation,
  type ProductionPlanningCreateProductionCenterMutationVariables,
  type ProductionPlanningDeleteProductionCenterByIdMutation,
  type ProductionPlanningDeleteProductionCenterByIdMutationVariables,
  type ProductionPlanningFindProductionCenterByIdQuery,
  type ProductionPlanningFindProductionCenterByIdQueryVariables,
  type ProductionPlanningFindProductionCenterQuery,
  type ProductionPlanningFindProductionCenterQueryVariables,
  type ProductionPlanningGetProductionCentersQuery,
  type ProductionPlanningGetProductionCentersQueryVariables,
  type ProductionPlanningPaginateProductionCentersQuery,
  type ProductionPlanningPaginateProductionCentersQueryVariables,
  type ProductionPlanningProductionCenterFieldsFragment,
  type ProductionPlanningUpdateProductionCenterByIdMutation,
  type ProductionPlanningUpdateProductionCenterByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningProductionCenterFields: TypedDocumentNode<
  ProductionPlanningProductionCenterFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningProductionCenterFields on ProductionPlanningProductionCenter {
    rowId
    name
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateProductionCentersQuery,
  ProductionPlanningPaginateProductionCentersQueryVariables
> = gql`
  query ProductionPlanningPaginateProductionCenters(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProductionCenters(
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
  ProductionPlanningGetProductionCentersQuery,
  ProductionPlanningGetProductionCentersQueryVariables
> = gql`
  query ProductionPlanningGetProductionCenters(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionCenters(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductionCenterFields
    }
  }
  ${productionPlanningProductionCenterFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindProductionCenterByIdQuery,
  ProductionPlanningFindProductionCenterByIdQueryVariables
> = gql`
  query ProductionPlanningFindProductionCenterById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProductionCenterById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningProductionCenterFields
    }
  }
  ${productionPlanningProductionCenterFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindProductionCenterQuery,
  ProductionPlanningFindProductionCenterQueryVariables
> = gql`
  query ProductionPlanningFindProductionCenter(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionCenter(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductionCenterFields
    }
  }
  ${productionPlanningProductionCenterFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateProductionCenterMutation,
  ProductionPlanningCreateProductionCenterMutationVariables
> = gql`
  mutation ProductionPlanningCreateProductionCenter(
    $payload: ProductionPlanningCreateProductionCenterInput!
  ) {
    productionPlanningCreateProductionCenter(payload: $payload) {
      ...ProductionPlanningProductionCenterFields
    }
  }
  ${productionPlanningProductionCenterFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateProductionCenterByIdMutation,
  ProductionPlanningUpdateProductionCenterByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateProductionCenterById(
    $payload: ProductionPlanningUpdateProductionCenterByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionCenterById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningProductionCenterFields
    }
  }
  ${productionPlanningProductionCenterFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteProductionCenterByIdMutation,
  ProductionPlanningDeleteProductionCenterByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteProductionCenterById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionCenterById(id: $id, constraint: $constraint) {
      ...ProductionPlanningProductionCenterFields
    }
  }
  ${productionPlanningProductionCenterFields}
`;
