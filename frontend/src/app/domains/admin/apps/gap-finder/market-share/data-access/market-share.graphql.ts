/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateMarketShareMutation,
  type GapFinderCreateMarketShareMutationVariables,
  type GapFinderCreateMarketSharesMutation,
  type GapFinderCreateMarketSharesMutationVariables,
  type GapFinderDeleteMarketShareByIdMutation,
  type GapFinderDeleteMarketShareByIdMutationVariables,
  type GapFinderDeleteMarketSharesMutation,
  type GapFinderDeleteMarketSharesMutationVariables,
  type GapFinderFindMarketShareByIdQuery,
  type GapFinderFindMarketShareByIdQueryVariables,
  type GapFinderFindMarketShareQuery,
  type GapFinderFindMarketShareQueryVariables,
  type GapFinderGetMarketSharesQuery,
  type GapFinderGetMarketSharesQueryVariables,
  type GapFinderMarketShareFieldsFragment,
  type GapFinderPaginateMarketSharesQuery,
  type GapFinderPaginateMarketSharesQueryVariables,
  type GapFinderUpdateMarketShareByIdMutation,
  type GapFinderUpdateMarketShareByIdMutationVariables,
  type GapFinderUpdateMarketSharesMutation,
  type GapFinderUpdateMarketSharesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderMarketShareFields: TypedDocumentNode<
  GapFinderMarketShareFieldsFragment,
  unknown
> = gql`
  fragment GapFinderMarketShareFields on GapFinderMarketShare {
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
    peerGroupHash
    fiscalYear
    engineVersion
    revenueSharePct
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateMarketSharesQuery,
  GapFinderPaginateMarketSharesQueryVariables
> = gql`
  query GapFinderPaginateMarketShares(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateMarketShares(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetMarketSharesQuery,
  GapFinderGetMarketSharesQueryVariables
> = gql`
  query GapFinderGetMarketShares($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetMarketShares(query: $query, constraint: $constraint) {
      id
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindMarketShareByIdQuery,
  GapFinderFindMarketShareByIdQueryVariables
> = gql`
  query GapFinderFindMarketShareById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindMarketShareById(id: $id, constraint: $constraint) {
      id
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindMarketShareQuery,
  GapFinderFindMarketShareQueryVariables
> = gql`
  query GapFinderFindMarketShare($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindMarketShare(query: $query, constraint: $constraint) {
      id
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateMarketShareMutation,
  GapFinderCreateMarketShareMutationVariables
> = gql`
  mutation GapFinderCreateMarketShare($payload: GapFinderCreateMarketShareInput!) {
    gapFinderCreateMarketShare(payload: $payload) {
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateMarketSharesMutation,
  GapFinderCreateMarketSharesMutationVariables
> = gql`
  mutation GapFinderCreateMarketShares($payload: [GapFinderCreateMarketShareInput]!) {
    gapFinderCreateMarketShares(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateMarketShareByIdMutation,
  GapFinderUpdateMarketShareByIdMutationVariables
> = gql`
  mutation GapFinderUpdateMarketShareById(
    $payload: GapFinderUpdateMarketShareByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateMarketShareById(payload: $payload, constraint: $constraint) {
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateMarketSharesMutation,
  GapFinderUpdateMarketSharesMutationVariables
> = gql`
  mutation GapFinderUpdateMarketShares(
    $payload: GapFinderUpdateMarketSharesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateMarketShares(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteMarketShareByIdMutation,
  GapFinderDeleteMarketShareByIdMutationVariables
> = gql`
  mutation GapFinderDeleteMarketShareById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteMarketShareById(id: $id, constraint: $constraint) {
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteMarketSharesMutation,
  GapFinderDeleteMarketSharesMutationVariables
> = gql`
  mutation GapFinderDeleteMarketShares(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteMarketShares(query: $query, constraint: $constraint) {
      ...GapFinderMarketShareFields
    }
  }
  ${gapFinderMarketShareFields}
`;
