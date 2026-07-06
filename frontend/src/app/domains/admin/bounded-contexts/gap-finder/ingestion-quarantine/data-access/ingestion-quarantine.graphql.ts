/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  source
  payload
  ruleViolated
  isResolved
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateIngestionQuarantines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateIngestionQuarantines(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetIngestionQuarantines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetIngestionQuarantines(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindIngestionQuarantineById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindIngestionQuarantineById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindIngestionQuarantine(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindIngestionQuarantine(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateIngestionQuarantine (
    $payload: GapFinderCreateIngestionQuarantineInput!
  ) {
    gapFinderCreateIngestionQuarantine (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateIngestionQuarantines(
    $payload: [GapFinderCreateIngestionQuarantineInput]!
  ) {
    gapFinderCreateIngestionQuarantines(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateIngestionQuarantineById (
    $payload: GapFinderUpdateIngestionQuarantineByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateIngestionQuarantineById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateIngestionQuarantines (
    $payload: GapFinderUpdateIngestionQuarantinesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateIngestionQuarantines (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteIngestionQuarantineById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteIngestionQuarantineById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteIngestionQuarantines (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteIngestionQuarantines (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
