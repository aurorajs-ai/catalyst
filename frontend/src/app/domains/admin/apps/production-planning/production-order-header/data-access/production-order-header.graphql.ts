/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
`;

// default methods
export const paginationQuery = gql`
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

export const getQuery = gql`
  query ProductionPlanningGetProductionOrderHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionOrderHeaders(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindProductionOrderHeaderById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProductionOrderHeaderById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindProductionOrderHeader(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderHeader(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateProductionOrderHeader (
    $payload: ProductionPlanningCreateProductionOrderHeaderInput!
  ) {
    productionPlanningCreateProductionOrderHeader (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateProductionOrderHeaders(
    $payload: [ProductionPlanningCreateProductionOrderHeaderInput]!
  ) {
    productionPlanningCreateProductionOrderHeaders(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateProductionOrderHeaderById (
    $payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderHeaderById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateProductionOrderHeaders (
    $payload: ProductionPlanningUpdateProductionOrderHeadersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderHeaders (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteProductionOrderHeaderById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderHeaderById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteProductionOrderHeaders (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderHeaders (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const provisionProductionOrderHeaderMutation = gql`
  mutation ProductionPlanningProvisionProductionOrderHeader(
    $payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningProvisionProductionOrderHeader(payload: $payload, constraint: $constraint)
  }
`;
