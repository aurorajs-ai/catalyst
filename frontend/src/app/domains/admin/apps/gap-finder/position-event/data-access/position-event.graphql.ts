/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreatePositionEventMutation,
  type GapFinderCreatePositionEventMutationVariables,
  type GapFinderDeletePositionEventByIdMutation,
  type GapFinderDeletePositionEventByIdMutationVariables,
  type GapFinderDeletePositionEventsMutation,
  type GapFinderDeletePositionEventsMutationVariables,
  type GapFinderFindPositionEventByIdQuery,
  type GapFinderFindPositionEventByIdQueryVariables,
  type GapFinderFindPositionEventQuery,
  type GapFinderFindPositionEventQueryVariables,
  type GapFinderGetPositionEventsQuery,
  type GapFinderGetPositionEventsQueryVariables,
  type GapFinderPaginatePositionEventsQuery,
  type GapFinderPaginatePositionEventsQueryVariables,
  type GapFinderPositionEventFieldsFragment,
  type GapFinderUpdatePositionEventByIdMutation,
  type GapFinderUpdatePositionEventByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderPositionEventFields: TypedDocumentNode<
  GapFinderPositionEventFieldsFragment,
  unknown
> = gql`
  fragment GapFinderPositionEventFields on GapFinderPositionEvent {
    rowId
    positionId
    position {
      id
      rowId
      status
      openedAt
      closedAt
      exitReason
      exitKillCriterion
      realizedPnl
      realizedPnlPct
      benchmarkSectorReturnPct
      benchmarkMarketReturnPct
      alphaVsSectorPct
      alphaVsMarketPct
    }
    kind
    eventDate
    price
    quantity
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginatePositionEventsQuery,
  GapFinderPaginatePositionEventsQueryVariables
> = gql`
  query GapFinderPaginatePositionEvents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginatePositionEvents(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetPositionEventsQuery,
  GapFinderGetPositionEventsQueryVariables
> = gql`
  query GapFinderGetPositionEvents($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetPositionEvents(query: $query, constraint: $constraint) {
      id
      ...GapFinderPositionEventFields
    }
  }
  ${gapFinderPositionEventFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindPositionEventByIdQuery,
  GapFinderFindPositionEventByIdQueryVariables
> = gql`
  query GapFinderFindPositionEventById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindPositionEventById(id: $id, constraint: $constraint) {
      id
      ...GapFinderPositionEventFields
    }
  }
  ${gapFinderPositionEventFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindPositionEventQuery,
  GapFinderFindPositionEventQueryVariables
> = gql`
  query GapFinderFindPositionEvent($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindPositionEvent(query: $query, constraint: $constraint) {
      id
      ...GapFinderPositionEventFields
    }
  }
  ${gapFinderPositionEventFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreatePositionEventMutation,
  GapFinderCreatePositionEventMutationVariables
> = gql`
  mutation GapFinderCreatePositionEvent($payload: GapFinderCreatePositionEventInput!) {
    gapFinderCreatePositionEvent(payload: $payload) {
      ...GapFinderPositionEventFields
    }
  }
  ${gapFinderPositionEventFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdatePositionEventByIdMutation,
  GapFinderUpdatePositionEventByIdMutationVariables
> = gql`
  mutation GapFinderUpdatePositionEventById(
    $payload: GapFinderUpdatePositionEventByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePositionEventById(payload: $payload, constraint: $constraint) {
      ...GapFinderPositionEventFields
    }
  }
  ${gapFinderPositionEventFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeletePositionEventByIdMutation,
  GapFinderDeletePositionEventByIdMutationVariables
> = gql`
  mutation GapFinderDeletePositionEventById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeletePositionEventById(id: $id, constraint: $constraint) {
      ...GapFinderPositionEventFields
    }
  }
  ${gapFinderPositionEventFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeletePositionEventsMutation,
  GapFinderDeletePositionEventsMutationVariables
> = gql`
  mutation GapFinderDeletePositionEvents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePositionEvents(query: $query, constraint: $constraint) {
      ...GapFinderPositionEventFields
    }
  }
  ${gapFinderPositionEventFields}
`;
