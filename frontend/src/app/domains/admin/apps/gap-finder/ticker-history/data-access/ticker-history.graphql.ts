/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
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
  ticker
  validFrom
  validTo
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateTickerHistories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateTickerHistories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetTickerHistories($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetTickerHistories(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindTickerHistoryById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindTickerHistoryById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindTickerHistory($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindTickerHistory(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateTickerHistory (
    $payload: GapFinderCreateTickerHistoryInput!
  ) {
    gapFinderCreateTickerHistory (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateTickerHistories($payload: [GapFinderCreateTickerHistoryInput]!) {
    gapFinderCreateTickerHistories(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateTickerHistoryById (
    $payload: GapFinderUpdateTickerHistoryByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateTickerHistoryById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateTickerHistories (
    $payload: GapFinderUpdateTickerHistoriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateTickerHistories (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteTickerHistoryById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteTickerHistoryById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteTickerHistories (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteTickerHistories (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
