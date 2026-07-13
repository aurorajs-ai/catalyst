/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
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

export const getQuery = gql`
  query ProductionPlanningGetProductionCenters(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionCenters(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindProductionCenterById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProductionCenterById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindProductionCenter(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionCenter(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateProductionCenter (
    $payload: ProductionPlanningCreateProductionCenterInput!
  ) {
    productionPlanningCreateProductionCenter (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateProductionCenters(
    $payload: [ProductionPlanningCreateProductionCenterInput]!
  ) {
    productionPlanningCreateProductionCenters(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateProductionCenterById (
    $payload: ProductionPlanningUpdateProductionCenterByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionCenterById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateProductionCenters (
    $payload: ProductionPlanningUpdateProductionCentersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionCenters (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteProductionCenterById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionCenterById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteProductionCenters (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionCenters (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
