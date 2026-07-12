/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  definitionKey
  name
  description
  categoryId
  category {
    id
    rowId
    name
    color
  }
  owner
  updateFrequency
  selection
  isSystem
  accountId
  visibility
  tenantId
  lastRunAt
  lastRowCount
  createdAt
  updatedAt
  favorites {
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
`;

// default methods
export const paginationQuery = gql`
  query ReportingPaginateReports($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: reportingPaginateReports(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ReportingGetReports($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: reportingGetReports(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ReportingFindReportById($id: ID, $constraint: QueryStatementInput) {
    object: reportingFindReportById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ReportingFindReport($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: reportingFindReport(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ReportingCreateReport (
    $payload: ReportingCreateReportInput!
  ) {
    reportingCreateReport (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ReportingCreateReports($payload: [ReportingCreateReportInput]!) {
    reportingCreateReports(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ReportingUpdateReportById (
    $payload: ReportingUpdateReportByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ReportingUpdateReports (
    $payload: ReportingUpdateReportsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReports (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ReportingDeleteReportById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    reportingDeleteReportById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ReportingDeleteReports (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingDeleteReports (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
export const getReportingCatalogReportQuery = gql`
  query ReportingGetReportingCatalogReport (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingGetReportingCatalogReport (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const executeReportReportMutation = gql`
  mutation ReportingExecuteReportReport(
    $payload: ReportingUpdateReportByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingExecuteReportReport(payload: $payload, constraint: $constraint)
  }
`;

export const toggleReportFavoriteReportMutation = gql`
  mutation ReportingToggleReportFavoriteReport(
    $payload: ReportingUpdateReportByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingToggleReportFavoriteReport(payload: $payload, constraint: $constraint)
  }
`;
