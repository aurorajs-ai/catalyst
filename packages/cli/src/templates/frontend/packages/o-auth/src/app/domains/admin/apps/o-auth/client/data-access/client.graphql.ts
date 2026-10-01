/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthClientFieldsFragment,
  type OAuthCreateClientMutation,
  type OAuthCreateClientMutationVariables,
  type OAuthDeleteClientByIdMutation,
  type OAuthDeleteClientByIdMutationVariables,
  type OAuthFindClientByIdQuery,
  type OAuthFindClientByIdQueryVariables,
  type OAuthFindClientQuery,
  type OAuthFindClientQueryVariables,
  type OAuthGetClientsQuery,
  type OAuthGetClientsQueryVariables,
  type OAuthPaginateClientsQuery,
  type OAuthPaginateClientsQueryVariables,
  type OAuthUpdateClientByIdMutation,
  type OAuthUpdateClientByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const oAuthClientFields: TypedDocumentNode<OAuthClientFieldsFragment, unknown> = gql`
  fragment OAuthClientFields on OAuthClient {
    rowId
    grantType
    applications {
      id
      rowId
      code
      name
      tokenEndpointAuthMethod
      isMaster
    }
    scopeOptions
    name
    isMaster
    authUrl
    redirect
    accessTokenLifetimeSeconds
    refreshTokenLifetimeSeconds
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  OAuthPaginateClientsQuery,
  OAuthPaginateClientsQueryVariables
> = gql`
  query OAuthPaginateClients($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateClients(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<OAuthGetClientsQuery, OAuthGetClientsQueryVariables> = gql`
  query OAuthGetClients($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: oAuthGetClients(query: $query, constraint: $constraint) {
      id
      ...OAuthClientFields
    }
  }
  ${oAuthClientFields}
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindClientByIdQuery,
  OAuthFindClientByIdQueryVariables
> = gql`
  query OAuthFindClientById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindClientById(id: $id, constraint: $constraint) {
      id
      ...OAuthClientFields
    }
  }
  ${oAuthClientFields}
`;

export const findQuery: TypedDocumentNode<OAuthFindClientQuery, OAuthFindClientQueryVariables> =
  gql`
    query OAuthFindClient($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: oAuthFindClient(query: $query, constraint: $constraint) {
        id
        ...OAuthClientFields
      }
    }
    ${oAuthClientFields}
  `;

export const createMutation: TypedDocumentNode<
  OAuthCreateClientMutation,
  OAuthCreateClientMutationVariables
> = gql`
  mutation OAuthCreateClient($payload: OAuthCreateClientInput!) {
    oAuthCreateClient(payload: $payload) {
      ...OAuthClientFields
    }
  }
  ${oAuthClientFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  OAuthUpdateClientByIdMutation,
  OAuthUpdateClientByIdMutationVariables
> = gql`
  mutation OAuthUpdateClientById(
    $payload: OAuthUpdateClientByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateClientById(payload: $payload, constraint: $constraint) {
      ...OAuthClientFields
    }
  }
  ${oAuthClientFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteClientByIdMutation,
  OAuthDeleteClientByIdMutationVariables
> = gql`
  mutation OAuthDeleteClientById($id: ID!, $constraint: QueryStatementInput) {
    oAuthDeleteClientById(id: $id, constraint: $constraint) {
      ...OAuthClientFields
    }
  }
  ${oAuthClientFields}
`;
