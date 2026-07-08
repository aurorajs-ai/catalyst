/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateCompanies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateCompanies(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetCompanies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetCompanies(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindCompanyById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindCompanyById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindCompany($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindCompany(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateCompany (
    $payload: GapFinderCreateCompanyInput!
  ) {
    gapFinderCreateCompany (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateCompanies($payload: [GapFinderCreateCompanyInput]!) {
    gapFinderCreateCompanies(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateCompanyById (
    $payload: GapFinderUpdateCompanyByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateCompanyById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateCompanies (
    $payload: GapFinderUpdateCompaniesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateCompanies (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteCompanyById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteCompanyById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteCompanies (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteCompanies (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
