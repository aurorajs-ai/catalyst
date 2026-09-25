/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ReportingCreateReportMutation,
  type ReportingCreateReportMutationVariables,
  type ReportingDeleteReportByIdMutation,
  type ReportingDeleteReportByIdMutationVariables,
  type ReportingDeleteReportsMutation,
  type ReportingDeleteReportsMutationVariables,
  type ReportingFindReportByIdQuery,
  type ReportingFindReportByIdQueryVariables,
  type ReportingFindReportQuery,
  type ReportingFindReportQueryVariables,
  type ReportingGetReportingCatalogReportQuery,
  type ReportingGetReportingCatalogReportQueryVariables,
  type ReportingGetReportsQuery,
  type ReportingGetReportsQueryVariables,
  type ReportingPaginateReportsQuery,
  type ReportingPaginateReportsQueryVariables,
  type ReportingReportFieldsFragment,
  type ReportingToggleReportFavoriteReportMutation,
  type ReportingToggleReportFavoriteReportMutationVariables,
  type ReportingUpdateReportByIdMutation,
  type ReportingUpdateReportByIdMutationVariables,
  type ReportingUpdateReportsMutation,
  type ReportingUpdateReportsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const reportingReportFields: TypedDocumentNode<ReportingReportFieldsFragment, unknown> = gql`
  fragment ReportingReportFields on ReportingReport {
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
      hasAddChildTenants
      meta
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ReportingPaginateReportsQuery,
  ReportingPaginateReportsQueryVariables
> = gql`
  query ReportingPaginateReports($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: reportingPaginateReports(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ReportingGetReportsQuery,
  ReportingGetReportsQueryVariables
> = gql`
  query ReportingGetReports($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: reportingGetReports(query: $query, constraint: $constraint) {
      id
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ReportingFindReportByIdQuery,
  ReportingFindReportByIdQueryVariables
> = gql`
  query ReportingFindReportById($id: ID, $constraint: QueryStatementInput) {
    object: reportingFindReportById(id: $id, constraint: $constraint) {
      id
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;

export const findQuery: TypedDocumentNode<
  ReportingFindReportQuery,
  ReportingFindReportQueryVariables
> = gql`
  query ReportingFindReport($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: reportingFindReport(query: $query, constraint: $constraint) {
      id
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;

export const createMutation: TypedDocumentNode<
  ReportingCreateReportMutation,
  ReportingCreateReportMutationVariables
> = gql`
  mutation ReportingCreateReport($payload: ReportingCreateReportInput!) {
    reportingCreateReport(payload: $payload) {
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ReportingUpdateReportByIdMutation,
  ReportingUpdateReportByIdMutationVariables
> = gql`
  mutation ReportingUpdateReportById(
    $payload: ReportingUpdateReportByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportById(payload: $payload, constraint: $constraint) {
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;

export const updateMutation: TypedDocumentNode<
  ReportingUpdateReportsMutation,
  ReportingUpdateReportsMutationVariables
> = gql`
  mutation ReportingUpdateReports(
    $payload: ReportingUpdateReportsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReports(payload: $payload, query: $query, constraint: $constraint) {
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ReportingDeleteReportByIdMutation,
  ReportingDeleteReportByIdMutationVariables
> = gql`
  mutation ReportingDeleteReportById($id: ID!, $constraint: QueryStatementInput) {
    reportingDeleteReportById(id: $id, constraint: $constraint) {
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;

export const deleteMutation: TypedDocumentNode<
  ReportingDeleteReportsMutation,
  ReportingDeleteReportsMutationVariables
> = gql`
  mutation ReportingDeleteReports($query: QueryStatementInput, $constraint: QueryStatementInput) {
    reportingDeleteReports(query: $query, constraint: $constraint) {
      ...ReportingReportFields
    }
  }
  ${reportingReportFields}
`;
// Queries additionalApis
//
// MANUALLY MAINTAINED — re-apply after regen: reportingGetReportingCatalogReport
// returns ReportingCatalogReport (design D8), NOT ReportingReport — it cannot
// reuse the ReportingReportFields fragment (declared `on ReportingReport`).
// The actual catalog screen consumes the hand-written
// report-catalog/data-access/report-catalog.graphql.ts document instead; this
// generated document is kept in sync with the SDL so codegen validation passes.
export const getReportingCatalogReportQuery: TypedDocumentNode<
  ReportingGetReportingCatalogReportQuery,
  ReportingGetReportingCatalogReportQueryVariables
> = gql`
  query ReportingGetReportingCatalogReport(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingGetReportingCatalogReport(query: $query, constraint: $constraint) {
      id
      definitionKey
      name
      description
      category {
        id
        name
        color
      }
      owner
      updateFrequency
      lastRunAt
      lastRowCount
      isSystem
      visibility
      favorites {
        id
      }
      resultMode
      filterDescriptors {
        id
        label
        widget
        operators
      }
    }
  }
`;
// static-graphql-documents (R2 additionalApi follow-up): `execute-report` (generated as
// `executeReportReportMutation`) had NO caller (verified) and used a fictitious
// `ReportingUpdateReportByIdInput!` payload + phantom `constraint` arg against a real schema of
// `(payload: ReportingExecuteReportInput!): ReportingReportResult!` (an object return needing a
// subfield selection, also missing here). The CORRECT, already-used implementation is the
// hand-written `reporting/report-catalog/data-access/execute-report.graphql.ts` (see §7.1's
// collision fix), consumed by `execute-report.fetcher.ts` — removed here in favor of it.
export const toggleReportFavoriteReportMutation: TypedDocumentNode<
  ReportingToggleReportFavoriteReportMutation,
  ReportingToggleReportFavoriteReportMutationVariables
> = gql`
  mutation ReportingToggleReportFavoriteReport(
    $payload: ReportingUpdateReportByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingToggleReportFavoriteReport(payload: $payload, constraint: $constraint)
  }
`;
