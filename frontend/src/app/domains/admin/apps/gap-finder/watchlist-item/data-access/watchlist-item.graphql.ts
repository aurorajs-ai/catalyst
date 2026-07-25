/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateWatchlistItemMutation,
  type GapFinderCreateWatchlistItemMutationVariables,
  type GapFinderCreateWatchlistItemsMutation,
  type GapFinderCreateWatchlistItemsMutationVariables,
  type GapFinderDeleteWatchlistItemByIdMutation,
  type GapFinderDeleteWatchlistItemByIdMutationVariables,
  type GapFinderDeleteWatchlistItemsMutation,
  type GapFinderDeleteWatchlistItemsMutationVariables,
  type GapFinderFindWatchlistItemByIdQuery,
  type GapFinderFindWatchlistItemByIdQueryVariables,
  type GapFinderFindWatchlistItemQuery,
  type GapFinderFindWatchlistItemQueryVariables,
  type GapFinderGetWatchlistItemsQuery,
  type GapFinderGetWatchlistItemsQueryVariables,
  type GapFinderPaginateWatchlistItemsQuery,
  type GapFinderPaginateWatchlistItemsQueryVariables,
  type GapFinderUpdateWatchlistItemByIdMutation,
  type GapFinderUpdateWatchlistItemByIdMutationVariables,
  type GapFinderUpdateWatchlistItemsMutation,
  type GapFinderUpdateWatchlistItemsMutationVariables,
  type GapFinderWatchlistItemFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderWatchlistItemFields: TypedDocumentNode<
  GapFinderWatchlistItemFieldsFragment,
  unknown
> = gql`
  fragment GapFinderWatchlistItemFields on GapFinderWatchlistItem {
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
    status
    nextEarnings
    notes
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateWatchlistItemsQuery,
  GapFinderPaginateWatchlistItemsQueryVariables
> = gql`
  query GapFinderPaginateWatchlistItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateWatchlistItems(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetWatchlistItemsQuery,
  GapFinderGetWatchlistItemsQueryVariables
> = gql`
  query GapFinderGetWatchlistItems($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetWatchlistItems(query: $query, constraint: $constraint) {
      id
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindWatchlistItemByIdQuery,
  GapFinderFindWatchlistItemByIdQueryVariables
> = gql`
  query GapFinderFindWatchlistItemById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindWatchlistItemById(id: $id, constraint: $constraint) {
      id
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindWatchlistItemQuery,
  GapFinderFindWatchlistItemQueryVariables
> = gql`
  query GapFinderFindWatchlistItem($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindWatchlistItem(query: $query, constraint: $constraint) {
      id
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateWatchlistItemMutation,
  GapFinderCreateWatchlistItemMutationVariables
> = gql`
  mutation GapFinderCreateWatchlistItem($payload: GapFinderCreateWatchlistItemInput!) {
    gapFinderCreateWatchlistItem(payload: $payload) {
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateWatchlistItemsMutation,
  GapFinderCreateWatchlistItemsMutationVariables
> = gql`
  mutation GapFinderCreateWatchlistItems($payload: [GapFinderCreateWatchlistItemInput]!) {
    gapFinderCreateWatchlistItems(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateWatchlistItemByIdMutation,
  GapFinderUpdateWatchlistItemByIdMutationVariables
> = gql`
  mutation GapFinderUpdateWatchlistItemById(
    $payload: GapFinderUpdateWatchlistItemByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateWatchlistItemById(payload: $payload, constraint: $constraint) {
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateWatchlistItemsMutation,
  GapFinderUpdateWatchlistItemsMutationVariables
> = gql`
  mutation GapFinderUpdateWatchlistItems(
    $payload: GapFinderUpdateWatchlistItemsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateWatchlistItems(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteWatchlistItemByIdMutation,
  GapFinderDeleteWatchlistItemByIdMutationVariables
> = gql`
  mutation GapFinderDeleteWatchlistItemById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteWatchlistItemById(id: $id, constraint: $constraint) {
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteWatchlistItemsMutation,
  GapFinderDeleteWatchlistItemsMutationVariables
> = gql`
  mutation GapFinderDeleteWatchlistItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteWatchlistItems(query: $query, constraint: $constraint) {
      ...GapFinderWatchlistItemFields
    }
  }
  ${gapFinderWatchlistItemFields}
`;
