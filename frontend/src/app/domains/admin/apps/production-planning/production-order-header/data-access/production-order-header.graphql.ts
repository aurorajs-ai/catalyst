/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateProductionOrderHeaderMutation,
  type ProductionPlanningCreateProductionOrderHeaderMutationVariables,
  type ProductionPlanningDeleteProductionOrderHeaderByIdMutation,
  type ProductionPlanningDeleteProductionOrderHeaderByIdMutationVariables,
  type ProductionPlanningFindProductionOrderHeaderByIdQuery,
  type ProductionPlanningFindProductionOrderHeaderByIdQueryVariables,
  type ProductionPlanningFindProductionOrderHeaderQuery,
  type ProductionPlanningFindProductionOrderHeaderQueryVariables,
  type ProductionPlanningGetProductionOrderHeadersQuery,
  type ProductionPlanningGetProductionOrderHeadersQueryVariables,
  type ProductionPlanningPaginateProductionOrderHeadersQuery,
  type ProductionPlanningPaginateProductionOrderHeadersQueryVariables,
  type ProductionPlanningProductionOrderHeaderFieldsFragment,
  type ProductionPlanningUpdateProductionOrderHeaderByIdMutation,
  type ProductionPlanningUpdateProductionOrderHeaderByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningProductionOrderHeaderFields: TypedDocumentNode<
  ProductionPlanningProductionOrderHeaderFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningProductionOrderHeaderFields on ProductionPlanningProductionOrderHeader {
    rowId
    productionCenterId
    productionCenter {
      id
      rowId
      name
    }
    code
    status
    productId
    product {
      id
      rowId
      name
      reference
    }
    estimatedStartDate
    estimatedEndDate
    startDate
    endDate
    totalEstimatedWeight
    totalWeight
    totalProcessedWeight
    totalDuration
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateProductionOrderHeadersQuery,
  ProductionPlanningPaginateProductionOrderHeadersQueryVariables
> = gql`
  query ProductionPlanningPaginateProductionOrderHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProductionOrderHeaders(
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
  ProductionPlanningGetProductionOrderHeadersQuery,
  ProductionPlanningGetProductionOrderHeadersQueryVariables
> = gql`
  query ProductionPlanningGetProductionOrderHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionOrderHeaders(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductionOrderHeaderFields
    }
  }
  ${productionPlanningProductionOrderHeaderFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindProductionOrderHeaderByIdQuery,
  ProductionPlanningFindProductionOrderHeaderByIdQueryVariables
> = gql`
  query ProductionPlanningFindProductionOrderHeaderById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProductionOrderHeaderById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningProductionOrderHeaderFields
    }
  }
  ${productionPlanningProductionOrderHeaderFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindProductionOrderHeaderQuery,
  ProductionPlanningFindProductionOrderHeaderQueryVariables
> = gql`
  query ProductionPlanningFindProductionOrderHeader(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderHeader(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductionOrderHeaderFields
    }
  }
  ${productionPlanningProductionOrderHeaderFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateProductionOrderHeaderMutation,
  ProductionPlanningCreateProductionOrderHeaderMutationVariables
> = gql`
  mutation ProductionPlanningCreateProductionOrderHeader(
    $payload: ProductionPlanningCreateProductionOrderHeaderInput!
  ) {
    productionPlanningCreateProductionOrderHeader(payload: $payload) {
      ...ProductionPlanningProductionOrderHeaderFields
    }
  }
  ${productionPlanningProductionOrderHeaderFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateProductionOrderHeaderByIdMutation,
  ProductionPlanningUpdateProductionOrderHeaderByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateProductionOrderHeaderById(
    $payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderHeaderById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningProductionOrderHeaderFields
    }
  }
  ${productionPlanningProductionOrderHeaderFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteProductionOrderHeaderByIdMutation,
  ProductionPlanningDeleteProductionOrderHeaderByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteProductionOrderHeaderById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderHeaderById(id: $id, constraint: $constraint) {
      ...ProductionPlanningProductionOrderHeaderFields
    }
  }
  ${productionPlanningProductionOrderHeaderFields}
`;

// static-graphql-documents (R2 additionalApi follow-up): `provision` (generated as
// `provisionProductionOrderHeaderMutation`) had NO caller anywhere (verified) and used a
// fictitious `ProductionPlanningUpdateProductionOrderHeaderByIdInput!` payload + phantom
// `constraint` arg against a real schema of `(id: ID!): Boolean!` — removed. No replacement
// exists yet (flagged as pending additionalApi work, see final report).
