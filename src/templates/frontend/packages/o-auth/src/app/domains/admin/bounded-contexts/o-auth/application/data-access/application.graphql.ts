/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  OAuthApplicationFieldsFragment,
  OAuthCreateApplicationMutation,
  OAuthCreateApplicationMutationVariables,
  OAuthCreateApplicationsMutation,
  OAuthCreateApplicationsMutationVariables,
  OAuthDeleteApplicationByIdMutation,
  OAuthDeleteApplicationByIdMutationVariables,
  OAuthDeleteApplicationsMutation,
  OAuthDeleteApplicationsMutationVariables,
  OAuthFindApplicationByIdQuery,
  OAuthFindApplicationByIdQueryVariables,
  OAuthFindApplicationQuery,
  OAuthFindApplicationQueryVariables,
  OAuthGetApplicationsQuery,
  OAuthGetApplicationsQueryVariables,
  OAuthPaginateApplicationsQuery,
  OAuthPaginateApplicationsQueryVariables,
  OAuthUpdateApplicationByIdMutation,
  OAuthUpdateApplicationByIdMutationVariables,
  OAuthUpdateApplicationsMutation,
  OAuthUpdateApplicationsMutationVariables,
} from '@src/src/app/aurora.types';

export const oAuthApplicationFields: TypedDocumentNode<
  OAuthApplicationFieldsFragment,
  unknown
> = gql`
  fragment OAuthApplicationFields on OAuthApplication {
    rowId
    code
    name
    secret
    isMaster
    clients {
      id
      rowId
      grantType
      scopeOptions
      name
      isMaster
      authUrl
      redirect
      accessTokenLifetimeSeconds
      refreshTokenLifetimeSeconds
      isActive
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  OAuthPaginateApplicationsQuery,
  OAuthPaginateApplicationsQueryVariables
> = gql`
  query OAuthPaginateApplications(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: oAuthPaginateApplications(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  OAuthGetApplicationsQuery,
  OAuthGetApplicationsQueryVariables
> = gql`
  query OAuthGetApplications(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: oAuthGetApplications(query: $query, constraint: $constraint) {
      id
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindApplicationByIdQuery,
  OAuthFindApplicationByIdQueryVariables
> = gql`
  query OAuthFindApplicationById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindApplicationById(id: $id, constraint: $constraint) {
      id
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;

export const findQuery: TypedDocumentNode<
  OAuthFindApplicationQuery,
  OAuthFindApplicationQueryVariables
> = gql`
  query OAuthFindApplication(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindApplication(query: $query, constraint: $constraint) {
      id
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;

export const createMutation: TypedDocumentNode<
  OAuthCreateApplicationMutation,
  OAuthCreateApplicationMutationVariables
> = gql`
  mutation OAuthCreateApplication($payload: OAuthCreateApplicationInput!) {
    oAuthCreateApplication(payload: $payload) {
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;

export const insertMutation: TypedDocumentNode<
  OAuthCreateApplicationsMutation,
  OAuthCreateApplicationsMutationVariables
> = gql`
  mutation OAuthCreateApplications($payload: [OAuthCreateApplicationInput]!) {
    oAuthCreateApplications(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  OAuthUpdateApplicationByIdMutation,
  OAuthUpdateApplicationByIdMutationVariables
> = gql`
  mutation OAuthUpdateApplicationById(
    $payload: OAuthUpdateApplicationByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplicationById(payload: $payload, constraint: $constraint) {
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;

export const updateMutation: TypedDocumentNode<
  OAuthUpdateApplicationsMutation,
  OAuthUpdateApplicationsMutationVariables
> = gql`
  mutation OAuthUpdateApplications(
    $payload: OAuthUpdateApplicationsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplications(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteApplicationByIdMutation,
  OAuthDeleteApplicationByIdMutationVariables
> = gql`
  mutation OAuthDeleteApplicationById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplicationById(id: $id, constraint: $constraint) {
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;

export const deleteMutation: TypedDocumentNode<
  OAuthDeleteApplicationsMutation,
  OAuthDeleteApplicationsMutationVariables
> = gql`
  mutation OAuthDeleteApplications(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplications(query: $query, constraint: $constraint) {
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;
