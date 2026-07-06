/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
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
  targetFiscalYear
  estimateDate
  revenueEstimate
  epsEstimate
  revenueEstimateHigh
  revenueEstimateLow
  analystCount
  source
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateAnalystEstimates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateAnalystEstimates(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetAnalystEstimates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetAnalystEstimates(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindAnalystEstimateById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAnalystEstimateById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindAnalystEstimate(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindAnalystEstimate(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateAnalystEstimate (
    $payload: GapFinderCreateAnalystEstimateInput!
  ) {
    gapFinderCreateAnalystEstimate (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateAnalystEstimates($payload: [GapFinderCreateAnalystEstimateInput]!) {
    gapFinderCreateAnalystEstimates(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateAnalystEstimateById (
    $payload: GapFinderUpdateAnalystEstimateByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAnalystEstimateById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateAnalystEstimates (
    $payload: GapFinderUpdateAnalystEstimatesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAnalystEstimates (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteAnalystEstimateById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAnalystEstimateById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteAnalystEstimates (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAnalystEstimates (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
