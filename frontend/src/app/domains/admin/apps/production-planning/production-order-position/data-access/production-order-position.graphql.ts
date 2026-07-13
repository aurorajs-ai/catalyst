/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
  totalKilosProcessed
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
`;

// default methods
export const paginationQuery = gql`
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

export const getQuery = gql`
  query ProductionPlanningGetProductionOrderPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionOrderPositions(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindProductionOrderPositionById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPositionById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindProductionOrderPosition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPosition(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateProductionOrderPosition (
    $payload: ProductionPlanningCreateProductionOrderPositionInput!
  ) {
    productionPlanningCreateProductionOrderPosition (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateProductionOrderPositions(
    $payload: [ProductionPlanningCreateProductionOrderPositionInput]!
  ) {
    productionPlanningCreateProductionOrderPositions(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateProductionOrderPositionById (
    $payload: ProductionPlanningUpdateProductionOrderPositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderPositionById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateProductionOrderPositions (
    $payload: ProductionPlanningUpdateProductionOrderPositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderPositions (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteProductionOrderPositionById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderPositionById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteProductionOrderPositions (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderPositions (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
// #region AI customizations
// The CLI scaffold blindly reused the aggregate's own \`fields\`/args shape for
// these two queries, but their real backend contracts differ (see
// ProductionPlanningGetOperatorAccountsProductionOrderPositionResolver /
// ProductionPlanningGetProcessesProductionOrderPositionResolver): no args +
// ProductionPlanningOperatorAccount[] for the first, a single
// productionOrderPositionId arg + ProductionPlanningProcess[] for the second.
// Corrected by hand — do not regenerate this block from the aggregate fields.
export const getOperatorAccountsProductionOrderPositionQuery = gql`
  query ProductionPlanningGetOperatorAccountsProductionOrderPosition {
    productionPlanningGetOperatorAccountsProductionOrderPosition {
      id
      username
      email
      name
      surname
    }
  }
`;

export const getProcessesProductionOrderPositionQuery = gql`
  query ProductionPlanningGetProcessesProductionOrderPosition($productionOrderPositionId: ID!) {
    productionPlanningGetProcessesProductionOrderPosition(
      productionOrderPositionId: $productionOrderPositionId
    ) {
      id
      rowId
      name
      isWeightRequired
      isEquipmentRequired
    }
  }
`;
// #endregion

// Mutation additionalApis
// #region AI customizations
// Same scaffold mismatch: ProductionPlanningCloseProductionOrderPositionResolver
// takes a single `id` arg and returns a boolean (no payload/constraint/selection).
export const closeProductionOrderPositionMutation = gql`
  mutation ProductionPlanningCloseProductionOrderPosition($id: ID!) {
    productionPlanningCloseProductionOrderPosition(id: $id)
  }
`;
// #endregion
