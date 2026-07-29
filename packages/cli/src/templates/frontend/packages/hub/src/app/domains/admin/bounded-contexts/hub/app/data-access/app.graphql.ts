/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  HubAppFieldsFragment,
  HubCreateAppMutation,
  HubCreateAppMutationVariables,
  HubCreateAppsMutation,
  HubCreateAppsMutationVariables,
  HubDeleteAppByIdMutation,
  HubDeleteAppByIdMutationVariables,
  HubDeleteAppsMutation,
  HubDeleteAppsMutationVariables,
  HubFindAppByIdQuery,
  HubFindAppByIdQueryVariables,
  HubFindAppQuery,
  HubFindAppQueryVariables,
  HubGetAppsQuery,
  HubGetAppsQueryVariables,
  HubPaginateAppsQuery,
  HubPaginateAppsQueryVariables,
  HubUpdateAppByIdMutation,
  HubUpdateAppByIdMutationVariables,
  HubUpdateAppsMutation,
  HubUpdateAppsMutationVariables,
} from '@src/src/app/aurora.types';

export const hubAppFields: TypedDocumentNode<HubAppFieldsFragment, unknown> =
  gql`
    fragment HubAppFields on HubApp {
      rowId
      code
      name
      description
      url
      icon
      color
      sort
      applicationId
      application {
        id
        rowId
        code
        name
        secret
        isMaster
      }
      isActive
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  HubPaginateAppsQuery,
  HubPaginateAppsQueryVariables
> = gql`
  query HubPaginateApps(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: hubPaginateApps(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  HubGetAppsQuery,
  HubGetAppsQueryVariables
> = gql`
  query HubGetApps(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: hubGetApps(query: $query, constraint: $constraint) {
      id
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const findByIdQuery: TypedDocumentNode<
  HubFindAppByIdQuery,
  HubFindAppByIdQueryVariables
> = gql`
  query HubFindAppById($id: ID, $constraint: QueryStatementInput) {
    object: hubFindAppById(id: $id, constraint: $constraint) {
      id
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const findQuery: TypedDocumentNode<
  HubFindAppQuery,
  HubFindAppQueryVariables
> = gql`
  query HubFindApp(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: hubFindApp(query: $query, constraint: $constraint) {
      id
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const createMutation: TypedDocumentNode<
  HubCreateAppMutation,
  HubCreateAppMutationVariables
> = gql`
  mutation HubCreateApp($payload: HubCreateAppInput!) {
    hubCreateApp(payload: $payload) {
      id
      ...HubAppFields
      credentials {
        hubServerUrl
        code
        secret
        redirectUri
      }
    }
  }
  ${hubAppFields}
`;

export const insertMutation: TypedDocumentNode<
  HubCreateAppsMutation,
  HubCreateAppsMutationVariables
> = gql`
  mutation HubCreateApps($payload: [HubCreateAppInput]!) {
    hubCreateApps(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  HubUpdateAppByIdMutation,
  HubUpdateAppByIdMutationVariables
> = gql`
  mutation HubUpdateAppById(
    $payload: HubUpdateAppByIdInput!
    $constraint: QueryStatementInput
  ) {
    hubUpdateAppById(payload: $payload, constraint: $constraint) {
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const updateMutation: TypedDocumentNode<
  HubUpdateAppsMutation,
  HubUpdateAppsMutationVariables
> = gql`
  mutation HubUpdateApps(
    $payload: HubUpdateAppsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubUpdateApps(payload: $payload, query: $query, constraint: $constraint) {
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  HubDeleteAppByIdMutation,
  HubDeleteAppByIdMutationVariables
> = gql`
  mutation HubDeleteAppById($id: ID!, $constraint: QueryStatementInput) {
    hubDeleteAppById(id: $id, constraint: $constraint) {
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const deleteMutation: TypedDocumentNode<
  HubDeleteAppsMutation,
  HubDeleteAppsMutationVariables
> = gql`
  mutation HubDeleteApps(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubDeleteApps(query: $query, constraint: $constraint) {
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;
