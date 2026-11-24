/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ReportingCreateReportCategoryMutation,
  type ReportingCreateReportCategoryMutationVariables,
  type ReportingDeleteReportCategoriesMutation,
  type ReportingDeleteReportCategoriesMutationVariables,
  type ReportingDeleteReportCategoryByIdMutation,
  type ReportingDeleteReportCategoryByIdMutationVariables,
  type ReportingFindReportCategoryByIdQuery,
  type ReportingFindReportCategoryByIdQueryVariables,
  type ReportingFindReportCategoryQuery,
  type ReportingFindReportCategoryQueryVariables,
  type ReportingGetReportCategoriesQuery,
  type ReportingGetReportCategoriesQueryVariables,
  type ReportingPaginateReportCategoriesQuery,
  type ReportingPaginateReportCategoriesQueryVariables,
  type ReportingReportCategoryFieldsFragment,
  type ReportingUpdateReportCategoriesMutation,
  type ReportingUpdateReportCategoriesMutationVariables,
  type ReportingUpdateReportCategoryByIdMutation,
  type ReportingUpdateReportCategoryByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const reportingReportCategoryFields: TypedDocumentNode<
  ReportingReportCategoryFieldsFragment,
  unknown
> = gql`
  fragment ReportingReportCategoryFields on ReportingReportCategory {
    rowId
    name
    color
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ReportingPaginateReportCategoriesQuery,
  ReportingPaginateReportCategoriesQueryVariables
> = gql`
  query ReportingPaginateReportCategories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: reportingPaginateReportCategories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ReportingGetReportCategoriesQuery,
  ReportingGetReportCategoriesQueryVariables
> = gql`
  query ReportingGetReportCategories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: reportingGetReportCategories(query: $query, constraint: $constraint) {
      id
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ReportingFindReportCategoryByIdQuery,
  ReportingFindReportCategoryByIdQueryVariables
> = gql`
  query ReportingFindReportCategoryById($id: ID, $constraint: QueryStatementInput) {
    object: reportingFindReportCategoryById(id: $id, constraint: $constraint) {
      id
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;

export const findQuery: TypedDocumentNode<
  ReportingFindReportCategoryQuery,
  ReportingFindReportCategoryQueryVariables
> = gql`
  query ReportingFindReportCategory($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: reportingFindReportCategory(query: $query, constraint: $constraint) {
      id
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;

export const createMutation: TypedDocumentNode<
  ReportingCreateReportCategoryMutation,
  ReportingCreateReportCategoryMutationVariables
> = gql`
  mutation ReportingCreateReportCategory($payload: ReportingCreateReportCategoryInput!) {
    reportingCreateReportCategory(payload: $payload) {
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ReportingUpdateReportCategoryByIdMutation,
  ReportingUpdateReportCategoryByIdMutationVariables
> = gql`
  mutation ReportingUpdateReportCategoryById(
    $payload: ReportingUpdateReportCategoryByIdInput!
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportCategoryById(payload: $payload, constraint: $constraint) {
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;

export const updateMutation: TypedDocumentNode<
  ReportingUpdateReportCategoriesMutation,
  ReportingUpdateReportCategoriesMutationVariables
> = gql`
  mutation ReportingUpdateReportCategories(
    $payload: ReportingUpdateReportCategoriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingUpdateReportCategories(payload: $payload, query: $query, constraint: $constraint) {
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ReportingDeleteReportCategoryByIdMutation,
  ReportingDeleteReportCategoryByIdMutationVariables
> = gql`
  mutation ReportingDeleteReportCategoryById($id: ID!, $constraint: QueryStatementInput) {
    reportingDeleteReportCategoryById(id: $id, constraint: $constraint) {
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;

export const deleteMutation: TypedDocumentNode<
  ReportingDeleteReportCategoriesMutation,
  ReportingDeleteReportCategoriesMutationVariables
> = gql`
  mutation ReportingDeleteReportCategories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    reportingDeleteReportCategories(query: $query, constraint: $constraint) {
      ...ReportingReportCategoryFields
    }
  }
  ${reportingReportCategoryFields}
`;
