/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateIngestionQuarantineMutation,
  type GapFinderCreateIngestionQuarantineMutationVariables,
  type GapFinderCreateIngestionQuarantinesMutation,
  type GapFinderCreateIngestionQuarantinesMutationVariables,
  type GapFinderDeleteIngestionQuarantineByIdMutation,
  type GapFinderDeleteIngestionQuarantineByIdMutationVariables,
  type GapFinderDeleteIngestionQuarantinesMutation,
  type GapFinderDeleteIngestionQuarantinesMutationVariables,
  type GapFinderFindIngestionQuarantineByIdQuery,
  type GapFinderFindIngestionQuarantineByIdQueryVariables,
  type GapFinderFindIngestionQuarantineQuery,
  type GapFinderFindIngestionQuarantineQueryVariables,
  type GapFinderGetIngestionQuarantinesQuery,
  type GapFinderGetIngestionQuarantinesQueryVariables,
  type GapFinderIngestionQuarantineFieldsFragment,
  type GapFinderPaginateIngestionQuarantinesQuery,
  type GapFinderPaginateIngestionQuarantinesQueryVariables,
  type GapFinderUpdateIngestionQuarantineByIdMutation,
  type GapFinderUpdateIngestionQuarantineByIdMutationVariables,
  type GapFinderUpdateIngestionQuarantinesMutation,
  type GapFinderUpdateIngestionQuarantinesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderIngestionQuarantineFields: TypedDocumentNode<
  GapFinderIngestionQuarantineFieldsFragment,
  unknown
> = gql`
  fragment GapFinderIngestionQuarantineFields on GapFinderIngestionQuarantine {
    rowId
    source
    payload
    ruleViolated
    isResolved
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateIngestionQuarantinesQuery,
  GapFinderPaginateIngestionQuarantinesQueryVariables
> = gql`
  query GapFinderPaginateIngestionQuarantines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateIngestionQuarantines(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetIngestionQuarantinesQuery,
  GapFinderGetIngestionQuarantinesQueryVariables
> = gql`
  query GapFinderGetIngestionQuarantines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetIngestionQuarantines(query: $query, constraint: $constraint) {
      id
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindIngestionQuarantineByIdQuery,
  GapFinderFindIngestionQuarantineByIdQueryVariables
> = gql`
  query GapFinderFindIngestionQuarantineById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindIngestionQuarantineById(id: $id, constraint: $constraint) {
      id
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindIngestionQuarantineQuery,
  GapFinderFindIngestionQuarantineQueryVariables
> = gql`
  query GapFinderFindIngestionQuarantine(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindIngestionQuarantine(query: $query, constraint: $constraint) {
      id
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateIngestionQuarantineMutation,
  GapFinderCreateIngestionQuarantineMutationVariables
> = gql`
  mutation GapFinderCreateIngestionQuarantine($payload: GapFinderCreateIngestionQuarantineInput!) {
    gapFinderCreateIngestionQuarantine(payload: $payload) {
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateIngestionQuarantinesMutation,
  GapFinderCreateIngestionQuarantinesMutationVariables
> = gql`
  mutation GapFinderCreateIngestionQuarantines(
    $payload: [GapFinderCreateIngestionQuarantineInput]!
  ) {
    gapFinderCreateIngestionQuarantines(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateIngestionQuarantineByIdMutation,
  GapFinderUpdateIngestionQuarantineByIdMutationVariables
> = gql`
  mutation GapFinderUpdateIngestionQuarantineById(
    $payload: GapFinderUpdateIngestionQuarantineByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateIngestionQuarantineById(payload: $payload, constraint: $constraint) {
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateIngestionQuarantinesMutation,
  GapFinderUpdateIngestionQuarantinesMutationVariables
> = gql`
  mutation GapFinderUpdateIngestionQuarantines(
    $payload: GapFinderUpdateIngestionQuarantinesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateIngestionQuarantines(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteIngestionQuarantineByIdMutation,
  GapFinderDeleteIngestionQuarantineByIdMutationVariables
> = gql`
  mutation GapFinderDeleteIngestionQuarantineById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteIngestionQuarantineById(id: $id, constraint: $constraint) {
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteIngestionQuarantinesMutation,
  GapFinderDeleteIngestionQuarantinesMutationVariables
> = gql`
  mutation GapFinderDeleteIngestionQuarantines(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteIngestionQuarantines(query: $query, constraint: $constraint) {
      ...GapFinderIngestionQuarantineFields
    }
  }
  ${gapFinderIngestionQuarantineFields}
`;
