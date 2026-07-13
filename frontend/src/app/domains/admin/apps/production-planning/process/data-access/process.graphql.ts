/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  isWeightRequired
  isEquipmentRequired
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProcesses(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ProductionPlanningGetProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProcesses(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindProcessById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProcessById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindProcess(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProcess(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateProcess (
    $payload: ProductionPlanningCreateProcessInput!
  ) {
    productionPlanningCreateProcess (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateProcesses($payload: [ProductionPlanningCreateProcessInput]!) {
    productionPlanningCreateProcesses(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateProcessById (
    $payload: ProductionPlanningUpdateProcessByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProcessById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateProcesses (
    $payload: ProductionPlanningUpdateProcessesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProcesses (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteProcessById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProcessById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteProcesses (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProcesses (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
