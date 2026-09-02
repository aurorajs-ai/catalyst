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
  type ProductionPlanningProvisionProductionOrderHeaderMutation,
  type ProductionPlanningProvisionProductionOrderHeaderMutationVariables,
  type ProductionPlanningUpdateProductionOrderHeaderByIdMutation,
  type ProductionPlanningUpdateProductionOrderHeaderByIdMutationVariables,
} from '@src/src/app/aurora.types';
import { type Apollo } from 'apollo-angular';
import gql from 'graphql-tag';
import { firstValueFrom } from 'rxjs';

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

// #region customizations — hand-written additionalApi mutation (the generated one had a wrong signature); do not drop on regen
export const provisionProductionOrderHeaderMutation: TypedDocumentNode<
  ProductionPlanningProvisionProductionOrderHeaderMutation,
  ProductionPlanningProvisionProductionOrderHeaderMutationVariables
> = gql`
  mutation ProductionPlanningProvisionProductionOrderHeader($id: ID!) {
    productionPlanningProvisionProductionOrderHeader(id: $id)
  }
`;

/**
 * Takes `apollo` explicitly instead of `inject(Apollo)` — this is called from component click
 * handlers (list actions cell, detail toolbar), not from a resolver or a composable already
 * wrapped in `runInInjectionContext`, so it must not depend on an active injection context.
 * Returns `Promise<void>` — no caller reads the mutation's raw boolean, only whether it settled.
 */
export async function mutateProvisionProductionOrderHeaderById(
  apollo: Apollo,
  id: string,
): Promise<void> {
  await firstValueFrom(
    apollo.mutate<
      ProductionPlanningProvisionProductionOrderHeaderMutation,
      ProductionPlanningProvisionProductionOrderHeaderMutationVariables
    >({
      mutation: provisionProductionOrderHeaderMutation,
      variables: { id },
    }),
  );
}
// #endregion customizations
