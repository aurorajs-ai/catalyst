/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderAnalystEstimateFieldsFragment,
  type GapFinderCreateAnalystEstimateMutation,
  type GapFinderCreateAnalystEstimateMutationVariables,
  type GapFinderDeleteAnalystEstimateByIdMutation,
  type GapFinderDeleteAnalystEstimateByIdMutationVariables,
  type GapFinderDeleteAnalystEstimatesMutation,
  type GapFinderDeleteAnalystEstimatesMutationVariables,
  type GapFinderFindAnalystEstimateByIdQuery,
  type GapFinderFindAnalystEstimateByIdQueryVariables,
  type GapFinderFindAnalystEstimateQuery,
  type GapFinderFindAnalystEstimateQueryVariables,
  type GapFinderGetAnalystEstimatesQuery,
  type GapFinderGetAnalystEstimatesQueryVariables,
  type GapFinderPaginateAnalystEstimatesQuery,
  type GapFinderPaginateAnalystEstimatesQueryVariables,
  type GapFinderUpdateAnalystEstimateByIdMutation,
  type GapFinderUpdateAnalystEstimateByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderAnalystEstimateFields: TypedDocumentNode<
  GapFinderAnalystEstimateFieldsFragment,
  unknown
> = gql`
  fragment GapFinderAnalystEstimateFields on GapFinderAnalystEstimate {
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
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateAnalystEstimatesQuery,
  GapFinderPaginateAnalystEstimatesQueryVariables
> = gql`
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

export const getQuery: TypedDocumentNode<
  GapFinderGetAnalystEstimatesQuery,
  GapFinderGetAnalystEstimatesQueryVariables
> = gql`
  query GapFinderGetAnalystEstimates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetAnalystEstimates(query: $query, constraint: $constraint) {
      id
      ...GapFinderAnalystEstimateFields
    }
  }
  ${gapFinderAnalystEstimateFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindAnalystEstimateByIdQuery,
  GapFinderFindAnalystEstimateByIdQueryVariables
> = gql`
  query GapFinderFindAnalystEstimateById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAnalystEstimateById(id: $id, constraint: $constraint) {
      id
      ...GapFinderAnalystEstimateFields
    }
  }
  ${gapFinderAnalystEstimateFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindAnalystEstimateQuery,
  GapFinderFindAnalystEstimateQueryVariables
> = gql`
  query GapFinderFindAnalystEstimate(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindAnalystEstimate(query: $query, constraint: $constraint) {
      id
      ...GapFinderAnalystEstimateFields
    }
  }
  ${gapFinderAnalystEstimateFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateAnalystEstimateMutation,
  GapFinderCreateAnalystEstimateMutationVariables
> = gql`
  mutation GapFinderCreateAnalystEstimate($payload: GapFinderCreateAnalystEstimateInput!) {
    gapFinderCreateAnalystEstimate(payload: $payload) {
      ...GapFinderAnalystEstimateFields
    }
  }
  ${gapFinderAnalystEstimateFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateAnalystEstimateByIdMutation,
  GapFinderUpdateAnalystEstimateByIdMutationVariables
> = gql`
  mutation GapFinderUpdateAnalystEstimateById(
    $payload: GapFinderUpdateAnalystEstimateByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAnalystEstimateById(payload: $payload, constraint: $constraint) {
      ...GapFinderAnalystEstimateFields
    }
  }
  ${gapFinderAnalystEstimateFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteAnalystEstimateByIdMutation,
  GapFinderDeleteAnalystEstimateByIdMutationVariables
> = gql`
  mutation GapFinderDeleteAnalystEstimateById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteAnalystEstimateById(id: $id, constraint: $constraint) {
      ...GapFinderAnalystEstimateFields
    }
  }
  ${gapFinderAnalystEstimateFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteAnalystEstimatesMutation,
  GapFinderDeleteAnalystEstimatesMutationVariables
> = gql`
  mutation GapFinderDeleteAnalystEstimates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAnalystEstimates(query: $query, constraint: $constraint) {
      ...GapFinderAnalystEstimateFields
    }
  }
  ${gapFinderAnalystEstimateFields}
`;
