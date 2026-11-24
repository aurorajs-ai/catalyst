/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateMailboxMutation,
  type ToolsCreateMailboxMutationVariables,
  type ToolsDeleteMailboxByIdMutation,
  type ToolsDeleteMailboxByIdMutationVariables,
  type ToolsDeleteMailboxesMutation,
  type ToolsDeleteMailboxesMutationVariables,
  type ToolsFindMailboxByIdQuery,
  type ToolsFindMailboxByIdQueryVariables,
  type ToolsFindMailboxQuery,
  type ToolsFindMailboxQueryVariables,
  type ToolsGetMailboxesQuery,
  type ToolsGetMailboxesQueryVariables,
  type ToolsGetSecretTemplateMailboxQuery,
  type ToolsGetSecretTemplateMailboxQueryVariables,
  type ToolsMailboxFieldsFragment,
  type ToolsPaginateMailboxesQuery,
  type ToolsPaginateMailboxesQueryVariables,
  type ToolsTestInboundConnectionMailboxMutation,
  type ToolsTestInboundConnectionMailboxMutationVariables,
  type ToolsTestOutboundConnectionMailboxMutation,
  type ToolsTestOutboundConnectionMailboxMutationVariables,
  type ToolsTestUnsavedInboundConnectionMailboxMutation,
  type ToolsTestUnsavedInboundConnectionMailboxMutationVariables,
  type ToolsTestUnsavedOutboundConnectionMailboxMutation,
  type ToolsTestUnsavedOutboundConnectionMailboxMutationVariables,
  type ToolsUpdateMailboxByIdMutation,
  type ToolsUpdateMailboxByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsMailboxFields: TypedDocumentNode<ToolsMailboxFieldsFragment, unknown> = gql`
  fragment ToolsMailboxFields on ToolsMailbox {
    rowId
    name
    address
    senderName
    inboundProvider
    inboundStatus
    outboundProvider
    outboundStatus
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateMailboxesQuery,
  ToolsPaginateMailboxesQueryVariables
> = gql`
  query ToolsPaginateMailboxes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateMailboxes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<ToolsGetMailboxesQuery, ToolsGetMailboxesQueryVariables> =
  gql`
    query ToolsGetMailboxes($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: toolsGetMailboxes(query: $query, constraint: $constraint) {
        id
        ...ToolsMailboxFields
      }
    }
    ${toolsMailboxFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindMailboxByIdQuery,
  ToolsFindMailboxByIdQueryVariables
> = gql`
  query ToolsFindMailboxById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindMailboxById(id: $id, constraint: $constraint) {
      id
      ...ToolsMailboxFields
    }
  }
  ${toolsMailboxFields}
`;

export const findQuery: TypedDocumentNode<ToolsFindMailboxQuery, ToolsFindMailboxQueryVariables> =
  gql`
    query ToolsFindMailbox($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: toolsFindMailbox(query: $query, constraint: $constraint) {
        id
        ...ToolsMailboxFields
      }
    }
    ${toolsMailboxFields}
  `;

export const createMutation: TypedDocumentNode<
  ToolsCreateMailboxMutation,
  ToolsCreateMailboxMutationVariables
> = gql`
  mutation ToolsCreateMailbox($payload: ToolsCreateMailboxInput!) {
    toolsCreateMailbox(payload: $payload) {
      ...ToolsMailboxFields
    }
  }
  ${toolsMailboxFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateMailboxByIdMutation,
  ToolsUpdateMailboxByIdMutationVariables
> = gql`
  mutation ToolsUpdateMailboxById(
    $payload: ToolsUpdateMailboxByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateMailboxById(payload: $payload, constraint: $constraint) {
      ...ToolsMailboxFields
    }
  }
  ${toolsMailboxFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteMailboxByIdMutation,
  ToolsDeleteMailboxByIdMutationVariables
> = gql`
  mutation ToolsDeleteMailboxById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteMailboxById(id: $id, constraint: $constraint) {
      ...ToolsMailboxFields
    }
  }
  ${toolsMailboxFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteMailboxesMutation,
  ToolsDeleteMailboxesMutationVariables
> = gql`
  mutation ToolsDeleteMailboxes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    toolsDeleteMailboxes(query: $query, constraint: $constraint) {
      ...ToolsMailboxFields
    }
  }
  ${toolsMailboxFields}
`;
// Queries additionalApis
// Arguments and selection refined by hand: the template is asked for by direction and provider and
// comes back as one JSON string, not as a list of mailboxes.
export const getSecretTemplateMailboxQuery: TypedDocumentNode<
  ToolsGetSecretTemplateMailboxQuery,
  ToolsGetSecretTemplateMailboxQueryVariables
> = gql`
  query ToolsGetSecretTemplateMailbox(
    $direction: ToolsMailboxDirectionEnum!
    $provider: GraphQLString!
  ) {
    toolsGetSecretTemplateMailbox(direction: $direction, provider: $provider) {
      template
    }
  }
`;
// Mutation additionalApis
// Payload and selection refined by hand: a failed test is an ANSWER ({ success, errorCode }), not
// an exception. Only `payload.id` (and `recipient` for the outbound test) is read by the handler.
export const testInboundConnectionMailboxMutation: TypedDocumentNode<
  ToolsTestInboundConnectionMailboxMutation,
  ToolsTestInboundConnectionMailboxMutationVariables
> = gql`
  mutation ToolsTestInboundConnectionMailbox(
    $payload: ToolsTestInboundConnectionMailboxInput!
    $constraint: QueryStatementInput
  ) {
    toolsTestInboundConnectionMailbox(payload: $payload, constraint: $constraint) {
      success
      errorCode
    }
  }
`;
export const testOutboundConnectionMailboxMutation: TypedDocumentNode<
  ToolsTestOutboundConnectionMailboxMutation,
  ToolsTestOutboundConnectionMailboxMutationVariables
> = gql`
  mutation ToolsTestOutboundConnectionMailbox(
    $payload: ToolsTestOutboundConnectionMailboxInput!
    $constraint: QueryStatementInput
  ) {
    toolsTestOutboundConnectionMailbox(payload: $payload, constraint: $constraint) {
      success
      errorCode
    }
  }
`;
// Stateless: the unsaved tests read and write no row; see the stored-secret tests above.
export const testUnsavedInboundConnectionMailboxMutation: TypedDocumentNode<
  ToolsTestUnsavedInboundConnectionMailboxMutation,
  ToolsTestUnsavedInboundConnectionMailboxMutationVariables
> = gql`
  mutation ToolsTestUnsavedInboundConnectionMailbox(
    $payload: ToolsTestUnsavedInboundConnectionMailboxInput!
    $constraint: QueryStatementInput
  ) {
    toolsTestUnsavedInboundConnectionMailbox(payload: $payload, constraint: $constraint) {
      success
      errorCode
    }
  }
`;
export const testUnsavedOutboundConnectionMailboxMutation: TypedDocumentNode<
  ToolsTestUnsavedOutboundConnectionMailboxMutation,
  ToolsTestUnsavedOutboundConnectionMailboxMutationVariables
> = gql`
  mutation ToolsTestUnsavedOutboundConnectionMailbox(
    $payload: ToolsTestUnsavedOutboundConnectionMailboxInput!
    $constraint: QueryStatementInput
  ) {
    toolsTestUnsavedOutboundConnectionMailbox(payload: $payload, constraint: $constraint) {
      success
      errorCode
    }
  }
`;
