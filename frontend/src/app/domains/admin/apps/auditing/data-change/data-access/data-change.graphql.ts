/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AuditingDataChangeFieldsFragment,
  type AuditingFindDataChangeByIdQuery,
  type AuditingFindDataChangeByIdQueryVariables,
  type AuditingFindDataChangeQuery,
  type AuditingFindDataChangeQueryVariables,
  type AuditingGetDataChangesQuery,
  type AuditingGetDataChangesQueryVariables,
  type AuditingPaginateDataChangesQuery,
  type AuditingPaginateDataChangesQueryVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const auditingDataChangeFields: TypedDocumentNode<
  AuditingDataChangeFieldsFragment,
  unknown
> = gql`
  fragment AuditingDataChangeFields on AuditingDataChange {
    rowId
    event
    modelPath
    modelName
    auditableId
    oldValue
    newValue
    actorKind
    actorId
    impersonatedBy
    tenantIds
    correlationId
    createdAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AuditingPaginateDataChangesQuery,
  AuditingPaginateDataChangesQueryVariables
> = gql`
  query AuditingPaginateDataChanges($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: auditingPaginateDataChanges(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AuditingGetDataChangesQuery,
  AuditingGetDataChangesQueryVariables
> = gql`
  query AuditingGetDataChanges($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: auditingGetDataChanges(query: $query, constraint: $constraint) {
      id
      ...AuditingDataChangeFields
    }
  }
  ${auditingDataChangeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AuditingFindDataChangeByIdQuery,
  AuditingFindDataChangeByIdQueryVariables
> = gql`
  query AuditingFindDataChangeById($id: ID, $constraint: QueryStatementInput) {
    object: auditingFindDataChangeById(id: $id, constraint: $constraint) {
      id
      ...AuditingDataChangeFields
    }
  }
  ${auditingDataChangeFields}
`;

export const findQuery: TypedDocumentNode<
  AuditingFindDataChangeQuery,
  AuditingFindDataChangeQueryVariables
> = gql`
  query AuditingFindDataChange($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: auditingFindDataChange(query: $query, constraint: $constraint) {
      id
      ...AuditingDataChangeFields
    }
  }
  ${auditingDataChangeFields}
`;
