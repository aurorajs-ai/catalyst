/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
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
  type
  detectedDate
  eventDate
  sourceUrl
  summary
  status
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateSpecialSituations(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateSpecialSituations(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetSpecialSituations(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetSpecialSituations(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindSpecialSituationById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindSpecialSituationById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindSpecialSituation(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindSpecialSituation(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateSpecialSituation (
    $payload: GapFinderCreateSpecialSituationInput!
  ) {
    gapFinderCreateSpecialSituation (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateSpecialSituations($payload: [GapFinderCreateSpecialSituationInput]!) {
    gapFinderCreateSpecialSituations(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateSpecialSituationById (
    $payload: GapFinderUpdateSpecialSituationByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSpecialSituationById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateSpecialSituations (
    $payload: GapFinderUpdateSpecialSituationsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSpecialSituations (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteSpecialSituationById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSpecialSituationById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteSpecialSituations (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSpecialSituations (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
