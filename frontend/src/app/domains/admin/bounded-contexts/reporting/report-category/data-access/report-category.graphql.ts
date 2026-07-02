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
  query ReportingPaginateReportCategories($query: QueryStatement, $constraint: QueryStatement) {
    pagination: reportingPaginateReportCategories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ReportingGetReportCategories($query: QueryStatement, $constraint: QueryStatement) {
    objects: reportingGetReportCategories(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ReportingFindReportCategoryById($id: ID, $constraint: QueryStatement) {
    object: reportingFindReportCategoryById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ReportingFindReportCategory($query: QueryStatement, $constraint: QueryStatement) {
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    reportingDeleteReportCategories (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
