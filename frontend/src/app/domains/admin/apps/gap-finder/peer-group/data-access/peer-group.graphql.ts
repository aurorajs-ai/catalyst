/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreatePeerGroupMutation,
  type GapFinderCreatePeerGroupMutationVariables,
  type GapFinderCreatePeerGroupsMutation,
  type GapFinderCreatePeerGroupsMutationVariables,
  type GapFinderDeletePeerGroupByIdMutation,
  type GapFinderDeletePeerGroupByIdMutationVariables,
  type GapFinderDeletePeerGroupsMutation,
  type GapFinderDeletePeerGroupsMutationVariables,
  type GapFinderFindPeerGroupByIdQuery,
  type GapFinderFindPeerGroupByIdQueryVariables,
  type GapFinderFindPeerGroupQuery,
  type GapFinderFindPeerGroupQueryVariables,
  type GapFinderGetPeerGroupsQuery,
  type GapFinderGetPeerGroupsQueryVariables,
  type GapFinderPaginatePeerGroupsQuery,
  type GapFinderPaginatePeerGroupsQueryVariables,
  type GapFinderPeerGroupFieldsFragment,
  type GapFinderUpdatePeerGroupByIdMutation,
  type GapFinderUpdatePeerGroupByIdMutationVariables,
  type GapFinderUpdatePeerGroupsMutation,
  type GapFinderUpdatePeerGroupsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderPeerGroupFields: TypedDocumentNode<
  GapFinderPeerGroupFieldsFragment,
  unknown
> = gql`
  fragment GapFinderPeerGroupFields on GapFinderPeerGroup {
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
    peerCompanyId
    peerCompany {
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
    source
    isActive
    curationReason
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginatePeerGroupsQuery,
  GapFinderPaginatePeerGroupsQueryVariables
> = gql`
  query GapFinderPaginatePeerGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginatePeerGroups(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetPeerGroupsQuery,
  GapFinderGetPeerGroupsQueryVariables
> = gql`
  query GapFinderGetPeerGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetPeerGroups(query: $query, constraint: $constraint) {
      id
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindPeerGroupByIdQuery,
  GapFinderFindPeerGroupByIdQueryVariables
> = gql`
  query GapFinderFindPeerGroupById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindPeerGroupById(id: $id, constraint: $constraint) {
      id
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindPeerGroupQuery,
  GapFinderFindPeerGroupQueryVariables
> = gql`
  query GapFinderFindPeerGroup($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindPeerGroup(query: $query, constraint: $constraint) {
      id
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreatePeerGroupMutation,
  GapFinderCreatePeerGroupMutationVariables
> = gql`
  mutation GapFinderCreatePeerGroup($payload: GapFinderCreatePeerGroupInput!) {
    gapFinderCreatePeerGroup(payload: $payload) {
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreatePeerGroupsMutation,
  GapFinderCreatePeerGroupsMutationVariables
> = gql`
  mutation GapFinderCreatePeerGroups($payload: [GapFinderCreatePeerGroupInput]!) {
    gapFinderCreatePeerGroups(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdatePeerGroupByIdMutation,
  GapFinderUpdatePeerGroupByIdMutationVariables
> = gql`
  mutation GapFinderUpdatePeerGroupById(
    $payload: GapFinderUpdatePeerGroupByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePeerGroupById(payload: $payload, constraint: $constraint) {
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdatePeerGroupsMutation,
  GapFinderUpdatePeerGroupsMutationVariables
> = gql`
  mutation GapFinderUpdatePeerGroups(
    $payload: GapFinderUpdatePeerGroupsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePeerGroups(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeletePeerGroupByIdMutation,
  GapFinderDeletePeerGroupByIdMutationVariables
> = gql`
  mutation GapFinderDeletePeerGroupById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeletePeerGroupById(id: $id, constraint: $constraint) {
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeletePeerGroupsMutation,
  GapFinderDeletePeerGroupsMutationVariables
> = gql`
  mutation GapFinderDeletePeerGroups(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePeerGroups(query: $query, constraint: $constraint) {
      ...GapFinderPeerGroupFields
    }
  }
  ${gapFinderPeerGroupFields}
`;
