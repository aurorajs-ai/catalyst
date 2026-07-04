/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  color
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ReportingPaginateReportCategories($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: reportingPaginateReportCategories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ReportingGetReportCategories($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: reportingGetReportCategories(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ReportingFindReportCategoryById($id: ID, $constraint: QueryStatementInput) {
    object: reportingFindReportCategoryById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ReportingFindReportCategory($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: reportingFindReportCategory(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ReportingCreateReportCategory (
    $payload: ReportingCreateReportCategoryInput!
  ) {
    reportingCreateReportCategory (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ReportingCreateReportCategories($payload: [ReportingCreateReportCategoryInput]!) {
    reportingCreateReportCategories(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ReportingUpdateReportCategoryById (
    $payload: ReportingUpdateReportCategoryByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportCategoryById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ReportingUpdateReportCategories (
    $payload: ReportingUpdateReportCategoriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportCategories (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ReportingDeleteReportCategoryById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    reportingDeleteReportCategoryById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ReportingDeleteReportCategories (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingDeleteReportCategories (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
