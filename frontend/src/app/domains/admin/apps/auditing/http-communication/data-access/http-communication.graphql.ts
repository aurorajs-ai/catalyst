/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AuditingFindHttpCommunicationByIdQuery,
  type AuditingFindHttpCommunicationByIdQueryVariables,
  type AuditingFindHttpCommunicationQuery,
  type AuditingFindHttpCommunicationQueryVariables,
  type AuditingGetHttpCommunicationsQuery,
  type AuditingGetHttpCommunicationsQueryVariables,
  type AuditingHttpCommunicationFieldsFragment,
  type AuditingPaginateHttpCommunicationsQuery,
  type AuditingPaginateHttpCommunicationsQueryVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const auditingHttpCommunicationFields: TypedDocumentNode<
  AuditingHttpCommunicationFieldsFragment,
  unknown
> = gql`
  fragment AuditingHttpCommunicationFields on AuditingHttpCommunication {
    rowId
    system
    captureLevel
    method
    url
    status
    durationMs
    error
    actorKind
    actorId
    impersonatedBy
    tenantIds
    correlationId
    businessKey
    requestHeaders
    responseHeaders
    requestBody
    responseBody
    requestBodySize
    responseBodySize
    requestBodyTruncated
    responseBodyTruncated
    startedAt
    createdAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AuditingPaginateHttpCommunicationsQuery,
  AuditingPaginateHttpCommunicationsQueryVariables
> = gql`
  query AuditingPaginateHttpCommunications(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: auditingPaginateHttpCommunications(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AuditingGetHttpCommunicationsQuery,
  AuditingGetHttpCommunicationsQueryVariables
> = gql`
  query AuditingGetHttpCommunications(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: auditingGetHttpCommunications(query: $query, constraint: $constraint) {
      id
      ...AuditingHttpCommunicationFields
    }
  }
  ${auditingHttpCommunicationFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AuditingFindHttpCommunicationByIdQuery,
  AuditingFindHttpCommunicationByIdQueryVariables
> = gql`
  query AuditingFindHttpCommunicationById($id: ID, $constraint: QueryStatementInput) {
    object: auditingFindHttpCommunicationById(id: $id, constraint: $constraint) {
      id
      ...AuditingHttpCommunicationFields
    }
  }
  ${auditingHttpCommunicationFields}
`;

export const findQuery: TypedDocumentNode<
  AuditingFindHttpCommunicationQuery,
  AuditingFindHttpCommunicationQueryVariables
> = gql`
  query AuditingFindHttpCommunication(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: auditingFindHttpCommunication(query: $query, constraint: $constraint) {
      id
      ...AuditingHttpCommunicationFields
    }
  }
  ${auditingHttpCommunicationFields}
`;
