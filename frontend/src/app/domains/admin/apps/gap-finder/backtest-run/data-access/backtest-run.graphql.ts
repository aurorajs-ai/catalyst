/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  engineVersion
  universe
  periodStart
  periodEnd
  rebalance
  params
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateBacktestRuns(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateBacktestRuns(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetBacktestRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetBacktestRuns(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindBacktestRunById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestRunById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindBacktestRun($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestRun(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateBacktestRun (
    $payload: GapFinderCreateBacktestRunInput!
  ) {
    gapFinderCreateBacktestRun (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateBacktestRuns($payload: [GapFinderCreateBacktestRunInput]!) {
    gapFinderCreateBacktestRuns(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateBacktestRunById (
    $payload: GapFinderUpdateBacktestRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateBacktestRunById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateBacktestRuns (
    $payload: GapFinderUpdateBacktestRunsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateBacktestRuns (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteBacktestRunById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteBacktestRunById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteBacktestRuns (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteBacktestRuns (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
