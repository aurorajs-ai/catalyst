/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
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
  query ProductionPlanningPaginateIssueTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateIssueTypes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ProductionPlanningGetIssueTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetIssueTypes(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindIssueTypeById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindIssueTypeById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindIssueType(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindIssueType(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateIssueType (
    $payload: ProductionPlanningCreateIssueTypeInput!
  ) {
    productionPlanningCreateIssueType (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateIssueTypes($payload: [ProductionPlanningCreateIssueTypeInput]!) {
    productionPlanningCreateIssueTypes(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateIssueTypeById (
    $payload: ProductionPlanningUpdateIssueTypeByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateIssueTypeById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateIssueTypes (
    $payload: ProductionPlanningUpdateIssueTypesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateIssueTypes (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteIssueTypeById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteIssueTypeById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteIssueTypes (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteIssueTypes (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
