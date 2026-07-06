/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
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
  peerGroupHash
  fiscalYear
  revenueSharePct
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateMarketShares(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateMarketShares(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetMarketShares($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetMarketShares(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindMarketShareById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindMarketShareById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindMarketShare($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindMarketShare(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateMarketShare (
    $payload: GapFinderCreateMarketShareInput!
  ) {
    gapFinderCreateMarketShare (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateMarketShares($payload: [GapFinderCreateMarketShareInput]!) {
    gapFinderCreateMarketShares(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateMarketShareById (
    $payload: GapFinderUpdateMarketShareByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateMarketShareById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateMarketShares (
    $payload: GapFinderUpdateMarketSharesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateMarketShares (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteMarketShareById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteMarketShareById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteMarketShares (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteMarketShares (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
