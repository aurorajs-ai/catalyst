/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateExtractionTemplateFieldMutation,
  type BusinessPartnerPortalCreateExtractionTemplateFieldMutationVariables,
  type BusinessPartnerPortalDeleteExtractionTemplateFieldByIdMutation,
  type BusinessPartnerPortalDeleteExtractionTemplateFieldByIdMutationVariables,
  type BusinessPartnerPortalExtractionTemplateFieldFieldsFragment,
  type BusinessPartnerPortalFindExtractionTemplateFieldByIdQuery,
  type BusinessPartnerPortalFindExtractionTemplateFieldByIdQueryVariables,
  type BusinessPartnerPortalFindExtractionTemplateFieldQuery,
  type BusinessPartnerPortalFindExtractionTemplateFieldQueryVariables,
  type BusinessPartnerPortalGetExtractionTemplateFieldsQuery,
  type BusinessPartnerPortalGetExtractionTemplateFieldsQueryVariables,
  type BusinessPartnerPortalPaginateExtractionTemplateFieldsQuery,
  type BusinessPartnerPortalPaginateExtractionTemplateFieldsQueryVariables,
  type BusinessPartnerPortalUpdateExtractionTemplateFieldByIdMutation,
  type BusinessPartnerPortalUpdateExtractionTemplateFieldByIdMutationVariables,
  type BusinessPartnerPortalUpdateExtractionTemplateFieldsMutation,
  type BusinessPartnerPortalUpdateExtractionTemplateFieldsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalExtractionTemplateFieldFields: TypedDocumentNode<
  BusinessPartnerPortalExtractionTemplateFieldFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalExtractionTemplateFieldFields on BusinessPartnerPortalExtractionTemplateField {
    rowId
    extractionFieldId
    extractionField {
      id
      rowId
      scope
      code
      origin
      context
    }
    isRequired
    context
    admittedValues
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateExtractionTemplateFieldsQuery,
  BusinessPartnerPortalPaginateExtractionTemplateFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateExtractionTemplateFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateExtractionTemplateFields(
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
  BusinessPartnerPortalGetExtractionTemplateFieldsQuery,
  BusinessPartnerPortalGetExtractionTemplateFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalGetExtractionTemplateFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetExtractionTemplateFields(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalExtractionTemplateFieldFields
    }
  }
  ${businessPartnerPortalExtractionTemplateFieldFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindExtractionTemplateFieldByIdQuery,
  BusinessPartnerPortalFindExtractionTemplateFieldByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindExtractionTemplateFieldById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindExtractionTemplateFieldById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalExtractionTemplateFieldFields
    }
  }
  ${businessPartnerPortalExtractionTemplateFieldFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindExtractionTemplateFieldQuery,
  BusinessPartnerPortalFindExtractionTemplateFieldQueryVariables
> = gql`
  query BusinessPartnerPortalFindExtractionTemplateField(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindExtractionTemplateField(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalExtractionTemplateFieldFields
    }
  }
  ${businessPartnerPortalExtractionTemplateFieldFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateExtractionTemplateFieldMutation,
  BusinessPartnerPortalCreateExtractionTemplateFieldMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateExtractionTemplateField(
    $payload: BusinessPartnerPortalCreateExtractionTemplateFieldInput!
  ) {
    businessPartnerPortalCreateExtractionTemplateField(payload: $payload) {
      ...BusinessPartnerPortalExtractionTemplateFieldFields
    }
  }
  ${businessPartnerPortalExtractionTemplateFieldFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateExtractionTemplateFieldByIdMutation,
  BusinessPartnerPortalUpdateExtractionTemplateFieldByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateExtractionTemplateFieldById(
    $payload: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateExtractionTemplateFieldById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalExtractionTemplateFieldFields
    }
  }
  ${businessPartnerPortalExtractionTemplateFieldFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateExtractionTemplateFieldsMutation,
  BusinessPartnerPortalUpdateExtractionTemplateFieldsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateExtractionTemplateFields(
    $payload: BusinessPartnerPortalUpdateExtractionTemplateFieldsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateExtractionTemplateFields(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalExtractionTemplateFieldFields
    }
  }
  ${businessPartnerPortalExtractionTemplateFieldFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteExtractionTemplateFieldByIdMutation,
  BusinessPartnerPortalDeleteExtractionTemplateFieldByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteExtractionTemplateFieldById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteExtractionTemplateFieldById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalExtractionTemplateFieldFields
    }
  }
  ${businessPartnerPortalExtractionTemplateFieldFields}
`;
