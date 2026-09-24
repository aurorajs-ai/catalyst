/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  // #region AI customizations — close batch action (T-194)
  type ProductionPlanningCloseProductionOrderPositionMutation,
  type ProductionPlanningCloseProductionOrderPositionMutationVariables,
  // #endregion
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
  // #region AI customizations — operator accounts catalog document (design.md D1)
  type ProductionPlanningGetOperatorAccountsForProductionOrderPositionQuery,
  type ProductionPlanningGetOperatorAccountsForProductionOrderPositionQueryVariables,
  // #endregion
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
// #region AI customizations — close batch action (T-194): `Apollo` used only as a parameter type,
// mirrors `production-order-header.graphql.ts`'s `mutateProvisionProductionOrderHeaderById`
import { type Apollo } from 'apollo-angular';
// #endregion
import gql from 'graphql-tag';
// #region AI customizations — close batch action (T-194)
import { firstValueFrom } from 'rxjs';
// #endregion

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
      hasAddChildTenants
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
//   — removed. At the time, `planner.graphql.ts`'s hand-written `getOperatorAccountsQuery` was the
//   only consumer of that field.
//   #region AI customizations — add-position-operator-selector (design.md D1): the position dialog
//   now has its own consumer too — the operator selector below, with its own document. It does NOT
//   import `getOperatorAccountsQuery` from `planner`: that module owns its query and its DTO
//   independently, and coupling the two sibling modules through an internal surface is exactly what
//   `design.md` D1 rejects. Duplicating the ~8-line document is cheaper than that coupling.
//   #endregion
// - `close` (generated as `closeProductionOrderPositionMutation`) had NO caller anywhere and used
//   a fictitious `ProductionPlanningUpdateProductionOrderPositionByIdInput!` payload + phantom
//   `constraint` arg against a real schema of `(id: ID!): Boolean!` — removed.
//   #region AI customizations — "Cerrar lote" row action (T-194): hand-written replacement below
//   (`closeProductionOrderPositionMutation` + `mutateCloseProductionOrderPositionById`) matching
//   the real schema exactly, mirroring `production-order-header.graphql.ts`'s
//   `provisionProductionOrderHeaderMutation` + `mutateProvisionProductionOrderHeaderById` pattern.
//   #endregion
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

// #region AI customizations — operator accounts catalog for the position dialog (design.md D1)
// Hand-written, sin argumentos (forma real del schema, `aurora.types.ts:5476`). Nombre de
// operación único en el frontend: `ProductionPlanningGetOperatorAccountsForPlanner` ya está tomado
// por `planner/data-access/planner.graphql.ts`.
export const getOperatorAccountsForProductionOrderPositionQuery: TypedDocumentNode<
  ProductionPlanningGetOperatorAccountsForProductionOrderPositionQuery,
  ProductionPlanningGetOperatorAccountsForProductionOrderPositionQueryVariables
> = gql`
  query ProductionPlanningGetOperatorAccountsForProductionOrderPosition {
    productionPlanningGetOperatorAccountsProductionOrderPosition {
      id
      username
      email
      name
      surname
    }
  }
`;
// #endregion

// #region AI customizations — close batch action (T-194): hand-written additionalApi mutation,
// see the comment above `getProcessesProductionOrderPositionQuery` for why the generated
// `closeProductionOrderPositionMutation` was removed.
export const closeProductionOrderPositionMutation: TypedDocumentNode<
  ProductionPlanningCloseProductionOrderPositionMutation,
  ProductionPlanningCloseProductionOrderPositionMutationVariables
> = gql`
  mutation ProductionPlanningCloseProductionOrderPosition($id: ID!) {
    productionPlanningCloseProductionOrderPosition(id: $id)
  }
`;

/**
 * Takes `apollo` explicitly instead of `inject(Apollo)` — called from a list-row click handler,
 * not from a resolver or a composable already wrapped in `runInInjectionContext`, so it must not
 * depend on an active injection context (mirrors `mutateProvisionProductionOrderHeaderById`).
 * Returns `Promise<void>` — no caller reads the mutation's raw boolean, only whether it settled;
 * the backend rejects with a 400 when the position is not `ON_HOLD`, surfaced by
 * `GRAPHQL_ERROR_HANDLER`.
 */
export async function mutateCloseProductionOrderPositionById(
  apollo: Apollo,
  id: string,
): Promise<void> {
  await firstValueFrom(
    apollo.mutate<
      ProductionPlanningCloseProductionOrderPositionMutation,
      ProductionPlanningCloseProductionOrderPositionMutationVariables
    >({
      mutation: closeProductionOrderPositionMutation,
      variables: { id },
    }),
  );
}
// #endregion
