/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  account {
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
  productionOrderPosition {
    id
    rowId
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
  }
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateAccountsProductionOrderPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateAccountsProductionOrderPositions(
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
  query ProductionPlanningGetAccountsProductionOrderPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetAccountsProductionOrderPositions(
      query: $query
      constraint: $constraint
    ) {
      accountId
      productionOrderPositionId
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindAccountProductionOrderPositionById(
    $accountId: ID
    $productionOrderPositionId: ID
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindAccountProductionOrderPositionById(
      accountId: $accountId
      productionOrderPositionId: $productionOrderPositionId
      constraint: $constraint
    ) {
      accountId
      productionOrderPositionId
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindAccountProductionOrderPosition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindAccountProductionOrderPosition(
      query: $query
      constraint: $constraint
    ) {
      accountId
      productionOrderPositionId
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateAccountProductionOrderPosition (
    $payload: ProductionPlanningCreateAccountProductionOrderPositionInput!
  ) {
    productionPlanningCreateAccountProductionOrderPosition (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateAccountsProductionOrderPositions(
    $payload: [ProductionPlanningCreateAccountProductionOrderPositionInput]!
  ) {
    productionPlanningCreateAccountsProductionOrderPositions(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateAccountProductionOrderPositionById (
    $payload: ProductionPlanningUpdateAccountProductionOrderPositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateAccountProductionOrderPositionById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateAccountsProductionOrderPositions (
    $payload: ProductionPlanningUpdateAccountsProductionOrderPositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateAccountsProductionOrderPositions (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteAccountProductionOrderPositionById (
    $accountId: ID!
    $productionOrderPositionId: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteAccountProductionOrderPositionById (
      accountId: $accountId
      productionOrderPositionId: $productionOrderPositionId
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteAccountsProductionOrderPositions (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteAccountsProductionOrderPositions (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
