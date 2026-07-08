/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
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
  fiscalYear
  revenue
  ebitda
  ebit
  netIncome
  fcf
  totalDebt
  netDebt
  cash
  equity
  sharesOutstanding
  grossMargin
  ebitdaMargin
  netMargin
  roic
  roe
  filingDate
  source
  ingestedAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateAnnualFinancials(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateAnnualFinancials(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetAnnualFinancials(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetAnnualFinancials(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindAnnualFinancialById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAnnualFinancialById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindAnnualFinancial(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindAnnualFinancial(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateAnnualFinancial (
    $payload: GapFinderCreateAnnualFinancialInput!
  ) {
    gapFinderCreateAnnualFinancial (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateAnnualFinancials($payload: [GapFinderCreateAnnualFinancialInput]!) {
    gapFinderCreateAnnualFinancials(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateAnnualFinancialById (
    $payload: GapFinderUpdateAnnualFinancialByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAnnualFinancialById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateAnnualFinancials (
    $payload: GapFinderUpdateAnnualFinancialsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAnnualFinancials (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteAnnualFinancialById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAnnualFinancialById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteAnnualFinancials (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAnnualFinancials (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
