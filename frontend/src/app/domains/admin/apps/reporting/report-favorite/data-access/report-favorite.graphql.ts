/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  report {
    id
    rowId
    definitionKey
    name
    description
    owner
    updateFrequency
    selection
    isSystem
    accountId
    visibility
    tenantId
    lastRunAt
    lastRowCount
  }
  account {
    id
    rowId
    type
    code
    email
    username
    isActive
    tags
    scopes
    dApplicationCodes
    dPermissions
    dTenants
    meta
  }
  isFavorite
`;

// default methods
export const paginationQuery = gql`
  query ReportingPaginateReportsFavorites($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: reportingPaginateReportsFavorites(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ReportingGetReportsFavorites($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: reportingGetReportsFavorites(query: $query, constraint: $constraint) {
      reportId
      accountId
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ReportingFindReportFavoriteById(
    $reportId: ID
    $accountId: ID
    $constraint: QueryStatementInput
  ) {
    object: reportingFindReportFavoriteById(
      reportId: $reportId
      accountId: $accountId
      constraint: $constraint
    ) {
      reportId
      accountId
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ReportingFindReportFavorite($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: reportingFindReportFavorite(query: $query, constraint: $constraint) {
      reportId
      accountId
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ReportingCreateReportFavorite (
    $payload: ReportingCreateReportFavoriteInput!
  ) {
    reportingCreateReportFavorite (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ReportingCreateReportsFavorites($payload: [ReportingCreateReportFavoriteInput]!) {
    reportingCreateReportsFavorites(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ReportingUpdateReportFavoriteById (
    $payload: ReportingUpdateReportFavoriteByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportFavoriteById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ReportingUpdateReportsFavorites (
    $payload: ReportingUpdateReportsFavoritesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportsFavorites (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ReportingDeleteReportFavoriteById (
    $reportId: ID!
    $accountId: ID!
    $constraint: QueryStatementInput
  ) {
    reportingDeleteReportFavoriteById (
      reportId: $reportId
      accountId: $accountId
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ReportingDeleteReportsFavorites (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingDeleteReportsFavorites (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
