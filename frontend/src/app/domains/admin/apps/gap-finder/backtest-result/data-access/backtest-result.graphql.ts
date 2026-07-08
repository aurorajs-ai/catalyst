/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  backtestRunId
  backtestRun {
    id
    rowId
    engineVersion
    universe
    periodStart
    periodEnd
    rebalance
    params
  }
  asOf
  companyId
  company {
    id
    rowId
    ticker
    name
    sector
    industry
    country
    cik
    isin
    fiscalYearEnd
    reportingCurrency
  }
  verdict
  compositeScore
  fwdReturn6M
  fwdReturn12M
  fwdReturn24M
  sectorReturn12M
  marketReturn12M
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateBacktestResults(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateBacktestResults(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetBacktestResults($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetBacktestResults(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindBacktestResultById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestResultById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindBacktestResult($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestResult(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateBacktestResult (
    $payload: GapFinderCreateBacktestResultInput!
  ) {
    gapFinderCreateBacktestResult (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateBacktestResults($payload: [GapFinderCreateBacktestResultInput]!) {
    gapFinderCreateBacktestResults(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateBacktestResultById (
    $payload: GapFinderUpdateBacktestResultByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateBacktestResultById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateBacktestResults (
    $payload: GapFinderUpdateBacktestResultsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateBacktestResults (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteBacktestResultById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteBacktestResultById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteBacktestResults (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteBacktestResults (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
