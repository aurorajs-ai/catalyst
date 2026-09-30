/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity-contact.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateLegalEntityContactMutation,
  type BusinessPartnerPortalCreateLegalEntityContactMutationVariables,
  type BusinessPartnerPortalDeleteLegalEntityContactByIdMutation,
  type BusinessPartnerPortalDeleteLegalEntityContactByIdMutationVariables,
  type BusinessPartnerPortalFindLegalEntityContactByIdQuery,
  type BusinessPartnerPortalFindLegalEntityContactByIdQueryVariables,
  type BusinessPartnerPortalFindLegalEntityContactQuery,
  type BusinessPartnerPortalFindLegalEntityContactQueryVariables,
  type BusinessPartnerPortalGetLegalEntityContactsQuery,
  type BusinessPartnerPortalGetLegalEntityContactsQueryVariables,
  type BusinessPartnerPortalLegalEntityContactFieldsFragment,
  type BusinessPartnerPortalPaginateLegalEntityContactsQuery,
  type BusinessPartnerPortalPaginateLegalEntityContactsQueryVariables,
  type BusinessPartnerPortalUpdateLegalEntityContactByIdMutation,
  type BusinessPartnerPortalUpdateLegalEntityContactByIdMutationVariables,
  type BusinessPartnerPortalUpdateLegalEntityContactsMutation,
  type BusinessPartnerPortalUpdateLegalEntityContactsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalLegalEntityContactFields: TypedDocumentNode<
  BusinessPartnerPortalLegalEntityContactFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalLegalEntityContactFields on BusinessPartnerPortalLegalEntityContact {
    rowId
    legalEntityId
    legalEntity {
      id
      rowId
      code
      externalId
      name
      legalName
      tin
      registrationNumber
      addressLine1
      addressLine2
      city
      postalCode
      mailboxAddress
      isConfigurationComplete
      sendWithUnmatchedTaxes
      rowAmountTolerance
      totalAmountTolerance
      isActive
      meta
    }
    name
    email
    langId
    lang {
      id
      rowId
      name
      image
      iso6392
      iso6393
      ietf
      externalId
      dir
      sort
      isActive
    }
    notificationTypes
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateLegalEntityContactsQuery,
  BusinessPartnerPortalPaginateLegalEntityContactsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateLegalEntityContacts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateLegalEntityContacts(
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
  BusinessPartnerPortalGetLegalEntityContactsQuery,
  BusinessPartnerPortalGetLegalEntityContactsQueryVariables
> = gql`
  query BusinessPartnerPortalGetLegalEntityContacts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetLegalEntityContacts(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalLegalEntityContactFields
    }
  }
  ${businessPartnerPortalLegalEntityContactFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindLegalEntityContactByIdQuery,
  BusinessPartnerPortalFindLegalEntityContactByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindLegalEntityContactById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindLegalEntityContactById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalLegalEntityContactFields
    }
  }
  ${businessPartnerPortalLegalEntityContactFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindLegalEntityContactQuery,
  BusinessPartnerPortalFindLegalEntityContactQueryVariables
> = gql`
  query BusinessPartnerPortalFindLegalEntityContact(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindLegalEntityContact(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalLegalEntityContactFields
    }
  }
  ${businessPartnerPortalLegalEntityContactFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateLegalEntityContactMutation,
  BusinessPartnerPortalCreateLegalEntityContactMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateLegalEntityContact(
    $payload: BusinessPartnerPortalCreateLegalEntityContactInput!
  ) {
    businessPartnerPortalCreateLegalEntityContact(payload: $payload) {
      ...BusinessPartnerPortalLegalEntityContactFields
    }
  }
  ${businessPartnerPortalLegalEntityContactFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateLegalEntityContactByIdMutation,
  BusinessPartnerPortalUpdateLegalEntityContactByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateLegalEntityContactById(
    $payload: BusinessPartnerPortalUpdateLegalEntityContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateLegalEntityContactById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalLegalEntityContactFields
    }
  }
  ${businessPartnerPortalLegalEntityContactFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateLegalEntityContactsMutation,
  BusinessPartnerPortalUpdateLegalEntityContactsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateLegalEntityContacts(
    $payload: BusinessPartnerPortalUpdateLegalEntityContactsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateLegalEntityContacts(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalLegalEntityContactFields
    }
  }
  ${businessPartnerPortalLegalEntityContactFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteLegalEntityContactByIdMutation,
  BusinessPartnerPortalDeleteLegalEntityContactByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteLegalEntityContactById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteLegalEntityContactById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalLegalEntityContactFields
    }
  }
  ${businessPartnerPortalLegalEntityContactFields}
`;
