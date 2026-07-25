/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateSourceRegistriesMutation,
  type GapFinderCreateSourceRegistriesMutationVariables,
  type GapFinderCreateSourceRegistryMutation,
  type GapFinderCreateSourceRegistryMutationVariables,
  type GapFinderDeleteSourceRegistriesMutation,
  type GapFinderDeleteSourceRegistriesMutationVariables,
  type GapFinderDeleteSourceRegistryByIdMutation,
  type GapFinderDeleteSourceRegistryByIdMutationVariables,
  type GapFinderFindSourceRegistryByIdQuery,
  type GapFinderFindSourceRegistryByIdQueryVariables,
  type GapFinderFindSourceRegistryQuery,
  type GapFinderFindSourceRegistryQueryVariables,
  type GapFinderGetSourceRegistriesQuery,
  type GapFinderGetSourceRegistriesQueryVariables,
  type GapFinderPaginateSourceRegistriesQuery,
  type GapFinderPaginateSourceRegistriesQueryVariables,
  type GapFinderSourceRegistryFieldsFragment,
  type GapFinderUpdateSourceRegistriesMutation,
  type GapFinderUpdateSourceRegistriesMutationVariables,
  type GapFinderUpdateSourceRegistryByIdMutation,
  type GapFinderUpdateSourceRegistryByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderSourceRegistryFields: TypedDocumentNode<
  GapFinderSourceRegistryFieldsFragment,
  unknown
> = gql`
  fragment GapFinderSourceRegistryFields on GapFinderSourceRegistry {
    rowId
    code
    capabilities
    isActive
    lastHealthcheck
    lastLatencyMs
    health
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateSourceRegistriesQuery,
  GapFinderPaginateSourceRegistriesQueryVariables
> = gql`
  query GapFinderPaginateSourceRegistries(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateSourceRegistries(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetSourceRegistriesQuery,
  GapFinderGetSourceRegistriesQueryVariables
> = gql`
  query GapFinderGetSourceRegistries(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetSourceRegistries(query: $query, constraint: $constraint) {
      id
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindSourceRegistryByIdQuery,
  GapFinderFindSourceRegistryByIdQueryVariables
> = gql`
  query GapFinderFindSourceRegistryById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindSourceRegistryById(id: $id, constraint: $constraint) {
      id
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindSourceRegistryQuery,
  GapFinderFindSourceRegistryQueryVariables
> = gql`
  query GapFinderFindSourceRegistry($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindSourceRegistry(query: $query, constraint: $constraint) {
      id
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateSourceRegistryMutation,
  GapFinderCreateSourceRegistryMutationVariables
> = gql`
  mutation GapFinderCreateSourceRegistry($payload: GapFinderCreateSourceRegistryInput!) {
    gapFinderCreateSourceRegistry(payload: $payload) {
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateSourceRegistriesMutation,
  GapFinderCreateSourceRegistriesMutationVariables
> = gql`
  mutation GapFinderCreateSourceRegistries($payload: [GapFinderCreateSourceRegistryInput]!) {
    gapFinderCreateSourceRegistries(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateSourceRegistryByIdMutation,
  GapFinderUpdateSourceRegistryByIdMutationVariables
> = gql`
  mutation GapFinderUpdateSourceRegistryById(
    $payload: GapFinderUpdateSourceRegistryByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSourceRegistryById(payload: $payload, constraint: $constraint) {
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateSourceRegistriesMutation,
  GapFinderUpdateSourceRegistriesMutationVariables
> = gql`
  mutation GapFinderUpdateSourceRegistries(
    $payload: GapFinderUpdateSourceRegistriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSourceRegistries(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteSourceRegistryByIdMutation,
  GapFinderDeleteSourceRegistryByIdMutationVariables
> = gql`
  mutation GapFinderDeleteSourceRegistryById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteSourceRegistryById(id: $id, constraint: $constraint) {
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteSourceRegistriesMutation,
  GapFinderDeleteSourceRegistriesMutationVariables
> = gql`
  mutation GapFinderDeleteSourceRegistries(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSourceRegistries(query: $query, constraint: $constraint) {
      ...GapFinderSourceRegistryFields
    }
  }
  ${gapFinderSourceRegistryFields}
`;
