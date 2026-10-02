/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthApplicationFieldsFragment,
  type OAuthCreateApplicationMutation,
  type OAuthCreateApplicationMutationVariables,
  type OAuthDeleteApplicationByIdMutation,
  type OAuthDeleteApplicationByIdMutationVariables,
  type OAuthFindApplicationByIdQuery,
  type OAuthFindApplicationByIdQueryVariables,
  type OAuthFindApplicationQuery,
  type OAuthFindApplicationQueryVariables,
  type OAuthGetApplicationsQuery,
  type OAuthGetApplicationsQueryVariables,
  type OAuthPaginateApplicationsQuery,
  type OAuthPaginateApplicationsQueryVariables,
  type OAuthUpdateApplicationByIdMutation,
  type OAuthUpdateApplicationByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const oAuthApplicationFields: TypedDocumentNode<OAuthApplicationFieldsFragment, unknown> =
  gql`
    fragment OAuthApplicationFields on OAuthApplication {
      rowId
      code
      name
      tokenEndpointAuthMethod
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
  query OAuthPaginateApplications($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateApplications(query: $query, constraint: $constraint) {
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
  query OAuthGetApplications($query: QueryStatementInput, $constraint: QueryStatementInput) {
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
  query OAuthFindApplication($query: QueryStatementInput, $constraint: QueryStatementInput) {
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

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteApplicationByIdMutation,
  OAuthDeleteApplicationByIdMutationVariables
> = gql`
  mutation OAuthDeleteApplicationById($id: ID!, $constraint: QueryStatementInput) {
    oAuthDeleteApplicationById(id: $id, constraint: $constraint) {
      ...OAuthApplicationFields
    }
  }
  ${oAuthApplicationFields}
`;
