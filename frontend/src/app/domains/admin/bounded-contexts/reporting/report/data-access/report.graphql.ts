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
  query ReportingPaginateReports($query: QueryStatement, $constraint: QueryStatement) {
    pagination: reportingPaginateReports(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ReportingGetReports($query: QueryStatement, $constraint: QueryStatement) {
    objects: reportingGetReports(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ReportingFindReportById($id: ID, $constraint: QueryStatement) {
    object: reportingFindReportById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ReportingFindReport($query: QueryStatement, $constraint: QueryStatement) {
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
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
    $constraint: QueryStatement
  ) {
    reportingExecuteReportReport(payload: $payload, constraint: $constraint)
  }
`;

export const toggleReportFavoriteReportMutation = gql`
  mutation ReportingToggleReportFavoriteReport(
    $payload: ReportingUpdateReportByIdInput!
    $constraint: QueryStatement
  ) {
    reportingToggleReportFavoriteReport(payload: $payload, constraint: $constraint)
  }
`;
