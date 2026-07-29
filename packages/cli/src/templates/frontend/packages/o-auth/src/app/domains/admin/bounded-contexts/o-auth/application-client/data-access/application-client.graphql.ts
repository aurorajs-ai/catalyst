/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  OAuthApplicationClientFieldsFragment,
  OAuthCreateApplicationClientMutation,
  OAuthCreateApplicationClientMutationVariables,
  OAuthCreateApplicationsClientsMutation,
  OAuthCreateApplicationsClientsMutationVariables,
  OAuthDeleteApplicationClientByIdMutation,
  OAuthDeleteApplicationClientByIdMutationVariables,
  OAuthDeleteApplicationsClientsMutation,
  OAuthDeleteApplicationsClientsMutationVariables,
  OAuthFindApplicationClientByIdQuery,
  OAuthFindApplicationClientByIdQueryVariables,
  OAuthFindApplicationClientQuery,
  OAuthFindApplicationClientQueryVariables,
  OAuthGetApplicationsClientsQuery,
  OAuthGetApplicationsClientsQueryVariables,
  OAuthPaginateApplicationsClientsQuery,
  OAuthPaginateApplicationsClientsQueryVariables,
  OAuthUpdateApplicationClientByIdMutation,
  OAuthUpdateApplicationClientByIdMutationVariables,
  OAuthUpdateApplicationsClientsMutation,
  OAuthUpdateApplicationsClientsMutationVariables,
} from '@src/src/app/aurora.types';

export const oAuthApplicationClientFields: TypedDocumentNode<
  OAuthApplicationClientFieldsFragment,
  unknown
> = gql`
  fragment OAuthApplicationClientFields on OAuthApplicationClient {
    application {
      id
      rowId
      code
      name
      secret
      isMaster
    }
    client {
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
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  OAuthPaginateApplicationsClientsQuery,
  OAuthPaginateApplicationsClientsQueryVariables
> = gql`
  query OAuthPaginateApplicationsClients(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: oAuthPaginateApplicationsClients(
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
  OAuthGetApplicationsClientsQuery,
  OAuthGetApplicationsClientsQueryVariables
> = gql`
  query OAuthGetApplicationsClients(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: oAuthGetApplicationsClients(
      query: $query
      constraint: $constraint
    ) {
      applicationId
      clientId
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindApplicationClientByIdQuery,
  OAuthFindApplicationClientByIdQueryVariables
> = gql`
  query OAuthFindApplicationClientById(
    $applicationId: ID
    $clientId: ID
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindApplicationClientById(
      applicationId: $applicationId
      clientId: $clientId
      constraint: $constraint
    ) {
      applicationId
      clientId
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;

export const findQuery: TypedDocumentNode<
  OAuthFindApplicationClientQuery,
  OAuthFindApplicationClientQueryVariables
> = gql`
  query OAuthFindApplicationClient(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindApplicationClient(query: $query, constraint: $constraint) {
      applicationId
      clientId
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;

export const createMutation: TypedDocumentNode<
  OAuthCreateApplicationClientMutation,
  OAuthCreateApplicationClientMutationVariables
> = gql`
  mutation OAuthCreateApplicationClient(
    $payload: OAuthCreateApplicationClientInput!
  ) {
    oAuthCreateApplicationClient(payload: $payload) {
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;

export const insertMutation: TypedDocumentNode<
  OAuthCreateApplicationsClientsMutation,
  OAuthCreateApplicationsClientsMutationVariables
> = gql`
  mutation OAuthCreateApplicationsClients(
    $payload: [OAuthCreateApplicationClientInput]!
  ) {
    oAuthCreateApplicationsClients(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  OAuthUpdateApplicationClientByIdMutation,
  OAuthUpdateApplicationClientByIdMutationVariables
> = gql`
  mutation OAuthUpdateApplicationClientById(
    $payload: OAuthUpdateApplicationClientByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplicationClientById(
      payload: $payload
      constraint: $constraint
    ) {
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;

export const updateMutation: TypedDocumentNode<
  OAuthUpdateApplicationsClientsMutation,
  OAuthUpdateApplicationsClientsMutationVariables
> = gql`
  mutation OAuthUpdateApplicationsClients(
    $payload: OAuthUpdateApplicationsClientsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplicationsClients(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteApplicationClientByIdMutation,
  OAuthDeleteApplicationClientByIdMutationVariables
> = gql`
  mutation OAuthDeleteApplicationClientById(
    $applicationId: ID!
    $clientId: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplicationClientById(
      applicationId: $applicationId
      clientId: $clientId
      constraint: $constraint
    ) {
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;

export const deleteMutation: TypedDocumentNode<
  OAuthDeleteApplicationsClientsMutation,
  OAuthDeleteApplicationsClientsMutationVariables
> = gql`
  mutation OAuthDeleteApplicationsClients(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplicationsClients(query: $query, constraint: $constraint) {
      ...OAuthApplicationClientFields
    }
  }
  ${oAuthApplicationClientFields}
`;
