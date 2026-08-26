/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateProductionOrderPositionMutation,
  type ProductionPlanningCreateProductionOrderPositionMutationVariables,
  type ProductionPlanningCreateProductionOrderPositionsMutation,
  type ProductionPlanningCreateProductionOrderPositionsMutationVariables,
  type ProductionPlanningDeleteProductionOrderPositionByIdMutation,
  type ProductionPlanningDeleteProductionOrderPositionByIdMutationVariables,
  type ProductionPlanningFindProductionOrderPositionByIdQuery,
  type ProductionPlanningFindProductionOrderPositionByIdQueryVariables,
  type ProductionPlanningFindProductionOrderPositionQuery,
  type ProductionPlanningFindProductionOrderPositionQueryVariables,
  type ProductionPlanningGetProcessesProductionOrderPositionQuery,
  type ProductionPlanningGetProcessesProductionOrderPositionQueryVariables,
  type ProductionPlanningGetProductionOrderPositionsQuery,
  type ProductionPlanningGetProductionOrderPositionsQueryVariables,
  type ProductionPlanningPaginateProductionOrderPositionsQuery,
  type ProductionPlanningPaginateProductionOrderPositionsQueryVariables,
  type ProductionPlanningProductionOrderPositionFieldsFragment,
  type ProductionPlanningUpdateProductionOrderPositionByIdMutation,
  type ProductionPlanningUpdateProductionOrderPositionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningProductionOrderPositionFields: TypedDocumentNode<
  ProductionPlanningProductionOrderPositionFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningProductionOrderPositionFields on ProductionPlanningProductionOrderPosition {
    rowId
    productionOrderHeaderId
    productionOrderHeader {
      id
      rowId
      code
      status
      estimatedStartDate
      estimatedEndDate
      startDate
      endDate
      totalEstimatedWeight
      totalWeight
      totalProcessedWeight
      totalDuration
      # region AI customizations — resolves the production center for the standalone form's edit mode (design.md D5.2)
      productionCenterId
      # endregion
    }
    status
    code
    batch
    roomIds
    equipments
    startDate
    endDate
    totalEstimatedWeight
    totalWeight
    totalProcessedWeight
    totalDuration
    accounts {
      id
      rowId
      type
      code
      email
      username
      isActive
      tags
      scopes
      dApplicationCodes
      dPermissions
      dTenants
      meta
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateProductionOrderPositionsQuery,
  ProductionPlanningPaginateProductionOrderPositionsQueryVariables
> = gql`
  query ProductionPlanningPaginateProductionOrderPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProductionOrderPositions(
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
  ProductionPlanningGetProductionOrderPositionsQuery,
  ProductionPlanningGetProductionOrderPositionsQueryVariables
> = gql`
  query ProductionPlanningGetProductionOrderPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionOrderPositions(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductionOrderPositionFields
    }
  }
  ${productionPlanningProductionOrderPositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindProductionOrderPositionByIdQuery,
  ProductionPlanningFindProductionOrderPositionByIdQueryVariables
> = gql`
  query ProductionPlanningFindProductionOrderPositionById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPositionById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningProductionOrderPositionFields
    }
  }
  ${productionPlanningProductionOrderPositionFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindProductionOrderPositionQuery,
  ProductionPlanningFindProductionOrderPositionQueryVariables
> = gql`
  query ProductionPlanningFindProductionOrderPosition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPosition(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductionOrderPositionFields
    }
  }
  ${productionPlanningProductionOrderPositionFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateProductionOrderPositionMutation,
  ProductionPlanningCreateProductionOrderPositionMutationVariables
> = gql`
  mutation ProductionPlanningCreateProductionOrderPosition(
    $payload: ProductionPlanningCreateProductionOrderPositionInput!
  ) {
    productionPlanningCreateProductionOrderPosition(payload: $payload) {
      ...ProductionPlanningProductionOrderPositionFields
    }
  }
  ${productionPlanningProductionOrderPositionFields}
`;

export const insertMutation: TypedDocumentNode<
  ProductionPlanningCreateProductionOrderPositionsMutation,
  ProductionPlanningCreateProductionOrderPositionsMutationVariables
> = gql`
  mutation ProductionPlanningCreateProductionOrderPositions(
    $payload: [ProductionPlanningCreateProductionOrderPositionInput]!
  ) {
    productionPlanningCreateProductionOrderPositions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateProductionOrderPositionByIdMutation,
  ProductionPlanningUpdateProductionOrderPositionByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateProductionOrderPositionById(
    $payload: ProductionPlanningUpdateProductionOrderPositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderPositionById(
      payload: $payload
      constraint: $constraint
    ) {
      ...ProductionPlanningProductionOrderPositionFields
    }
  }
  ${productionPlanningProductionOrderPositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteProductionOrderPositionByIdMutation,
  ProductionPlanningDeleteProductionOrderPositionByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteProductionOrderPositionById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderPositionById(id: $id, constraint: $constraint) {
      ...ProductionPlanningProductionOrderPositionFields
    }
  }
  ${productionPlanningProductionOrderPositionFields}
`;

// Queries additionalApis
// static-graphql-documents (R2 additionalApi follow-up):
// - `get-operator-accounts` (generated as `getOperatorAccountsProductionOrderPositionQuery`) had
//   NO caller anywhere (verified) and the real schema field takes NO arguments at all
//   (`productionPlanningGetOperatorAccountsProductionOrderPosition: [ProductionPlanningOperatorAccount]!`)
//   — removed. `production-planning/planner/data-access/planner.graphql.ts`'s hand-written
//   `getOperatorAccountsQuery` already covers this need for the one real consumer (the planner
//   board), with the correct (argument-less) shape.
// - `close` (generated as `closeProductionOrderPositionMutation`) had NO caller anywhere and used
//   a fictitious `ProductionPlanningUpdateProductionOrderPositionByIdInput!` payload + phantom
//   `constraint` arg against a real schema of `(id: ID!): Boolean!` — removed, no replacement
//   exists yet (flagged as pending additionalApi work, see final report).
// - `get-processes` IS actively consumed by `production-dashboard.service.ts`'s
//   `getProcessesForPosition`, which already sends only `{ productionOrderPositionId }` (matching
//   the real schema exactly) and reads back `DashboardProcess` (`Pick<ProductionPlanningProcess,
//   'id'|'name'|'isWeightRequired'|'isEquipmentRequired'>`) — corrected below to that exact
//   argument + a matching inline selection (a fragment import from `process/data-access` would
//   pull unrelated fields the dashboard never uses).
export const getProcessesProductionOrderPositionQuery: TypedDocumentNode<
  ProductionPlanningGetProcessesProductionOrderPositionQuery,
  ProductionPlanningGetProcessesProductionOrderPositionQueryVariables
> = gql`
  query ProductionPlanningGetProcessesProductionOrderPosition($productionOrderPositionId: ID!) {
    productionPlanningGetProcessesProductionOrderPosition(
      productionOrderPositionId: $productionOrderPositionId
    ) {
      id
      name
      isWeightRequired
      isEquipmentRequired
    }
  }
`;
