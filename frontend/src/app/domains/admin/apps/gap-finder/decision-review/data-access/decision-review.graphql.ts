/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateDecisionReviewMutation,
  type GapFinderCreateDecisionReviewMutationVariables,
  type GapFinderDecisionReviewFieldsFragment,
  type GapFinderDeleteDecisionReviewByIdMutation,
  type GapFinderDeleteDecisionReviewByIdMutationVariables,
  type GapFinderDeleteDecisionReviewsMutation,
  type GapFinderDeleteDecisionReviewsMutationVariables,
  type GapFinderFindDecisionReviewByIdQuery,
  type GapFinderFindDecisionReviewByIdQueryVariables,
  type GapFinderFindDecisionReviewQuery,
  type GapFinderFindDecisionReviewQueryVariables,
  type GapFinderGetDecisionReviewsQuery,
  type GapFinderGetDecisionReviewsQueryVariables,
  type GapFinderPaginateDecisionReviewsQuery,
  type GapFinderPaginateDecisionReviewsQueryVariables,
  type GapFinderUpdateDecisionReviewByIdMutation,
  type GapFinderUpdateDecisionReviewByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderDecisionReviewFields: TypedDocumentNode<
  GapFinderDecisionReviewFieldsFragment,
  unknown
> = gql`
  fragment GapFinderDecisionReviewFields on GapFinderDecisionReview {
    rowId
    decisionId
    decision {
      id
      rowId
      outcome
      comment
      discardCategory
      waitKind
      interestPriceLow
      interestPriceHigh
      ownThesis
      killCriteria
      priceAtDecision
      benchmarkSector
      benchmarkMarket
    }
    horizonMonths
    assetReturnPct
    sectorReturnPct
    marketReturnPct
    alphaVsSectorPct
    alphaVsMarketPct
    rangeReached
    computedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateDecisionReviewsQuery,
  GapFinderPaginateDecisionReviewsQueryVariables
> = gql`
  query GapFinderPaginateDecisionReviews(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateDecisionReviews(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetDecisionReviewsQuery,
  GapFinderGetDecisionReviewsQueryVariables
> = gql`
  query GapFinderGetDecisionReviews($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetDecisionReviews(query: $query, constraint: $constraint) {
      id
      ...GapFinderDecisionReviewFields
    }
  }
  ${gapFinderDecisionReviewFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindDecisionReviewByIdQuery,
  GapFinderFindDecisionReviewByIdQueryVariables
> = gql`
  query GapFinderFindDecisionReviewById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindDecisionReviewById(id: $id, constraint: $constraint) {
      id
      ...GapFinderDecisionReviewFields
    }
  }
  ${gapFinderDecisionReviewFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindDecisionReviewQuery,
  GapFinderFindDecisionReviewQueryVariables
> = gql`
  query GapFinderFindDecisionReview($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindDecisionReview(query: $query, constraint: $constraint) {
      id
      ...GapFinderDecisionReviewFields
    }
  }
  ${gapFinderDecisionReviewFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateDecisionReviewMutation,
  GapFinderCreateDecisionReviewMutationVariables
> = gql`
  mutation GapFinderCreateDecisionReview($payload: GapFinderCreateDecisionReviewInput!) {
    gapFinderCreateDecisionReview(payload: $payload) {
      ...GapFinderDecisionReviewFields
    }
  }
  ${gapFinderDecisionReviewFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateDecisionReviewByIdMutation,
  GapFinderUpdateDecisionReviewByIdMutationVariables
> = gql`
  mutation GapFinderUpdateDecisionReviewById(
    $payload: GapFinderUpdateDecisionReviewByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateDecisionReviewById(payload: $payload, constraint: $constraint) {
      ...GapFinderDecisionReviewFields
    }
  }
  ${gapFinderDecisionReviewFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteDecisionReviewByIdMutation,
  GapFinderDeleteDecisionReviewByIdMutationVariables
> = gql`
  mutation GapFinderDeleteDecisionReviewById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteDecisionReviewById(id: $id, constraint: $constraint) {
      ...GapFinderDecisionReviewFields
    }
  }
  ${gapFinderDecisionReviewFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteDecisionReviewsMutation,
  GapFinderDeleteDecisionReviewsMutationVariables
> = gql`
  mutation GapFinderDeleteDecisionReviews(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteDecisionReviews(query: $query, constraint: $constraint) {
      ...GapFinderDecisionReviewFields
    }
  }
  ${gapFinderDecisionReviewFields}
`;
