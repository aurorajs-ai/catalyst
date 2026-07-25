/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePartnerContactMutation,
  type BusinessPartnerPortalCreatePartnerContactMutationVariables,
  type BusinessPartnerPortalCreatePartnerContactTenantMutation,
  type BusinessPartnerPortalCreatePartnerContactTenantMutationVariables,
  type BusinessPartnerPortalDeleteByIdPartnerContactTenantMutation,
  type BusinessPartnerPortalDeleteByIdPartnerContactTenantMutationVariables,
  type BusinessPartnerPortalDeletePartnerContactByIdMutation,
  type BusinessPartnerPortalDeletePartnerContactByIdMutationVariables,
  type BusinessPartnerPortalFindByIdPartnerContactTenantQuery,
  type BusinessPartnerPortalFindByIdPartnerContactTenantQueryVariables,
  type BusinessPartnerPortalFindPartnerContactByIdQuery,
  type BusinessPartnerPortalFindPartnerContactByIdQueryVariables,
  type BusinessPartnerPortalFindPartnerContactQuery,
  type BusinessPartnerPortalFindPartnerContactQueryVariables,
  type BusinessPartnerPortalGetPartnerContactsQuery,
  type BusinessPartnerPortalGetPartnerContactsQueryVariables,
  type BusinessPartnerPortalPaginatePartnerContactsQuery,
  type BusinessPartnerPortalPaginatePartnerContactsQueryVariables,
  type BusinessPartnerPortalPaginatePartnerContactTenantQuery,
  type BusinessPartnerPortalPaginatePartnerContactTenantQueryVariables,
  type BusinessPartnerPortalPartnerContactFieldsFragment,
  type BusinessPartnerPortalUpdateByIdPartnerContactTenantMutation,
  type BusinessPartnerPortalUpdateByIdPartnerContactTenantMutationVariables,
  type BusinessPartnerPortalUpdatePartnerContactByIdMutation,
  type BusinessPartnerPortalUpdatePartnerContactByIdMutationVariables,
  type BusinessPartnerPortalUpdatePartnerContactsMutation,
  type BusinessPartnerPortalUpdatePartnerContactsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPartnerContactFields: TypedDocumentNode<
  BusinessPartnerPortalPartnerContactFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPartnerContactFields on BusinessPartnerPortalPartnerContact {
    rowId
    tenantId
    tenant {
      id
      rowId
      name
      code
      logo
      isActive
      meta
    }
    businessPartnerId
    businessPartner {
      id
      rowId
      externalId
      type
      tin
      email
      website
      phone
      phoneCountryPrefix
      phoneSanitized
      meta
    }
    firstName
    lastName
    position
    department
    email
    phone
    phoneCountryPrefix
    phoneSanitized
    mobile
    mobileCountryPrefix
    mobileSanitized
    isPrincipal
    isActive
    isUser
    accountId
    account {
      id
      rowId
      type
      code
      email
      username
      isActive
      tags
      scopes
      dApplicationCodes
      dPermissions
      dTenants
      meta
    }
    notes
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePartnerContactsQuery,
  BusinessPartnerPortalPaginatePartnerContactsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePartnerContacts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePartnerContacts(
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
  BusinessPartnerPortalGetPartnerContactsQuery,
  BusinessPartnerPortalGetPartnerContactsQueryVariables
> = gql`
  query BusinessPartnerPortalGetPartnerContacts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPartnerContacts(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerContactByIdQuery,
  BusinessPartnerPortalFindPartnerContactByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerContactById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindPartnerContactById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerContactQuery,
  BusinessPartnerPortalFindPartnerContactQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerContact(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPartnerContact(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePartnerContactMutation,
  BusinessPartnerPortalCreatePartnerContactMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePartnerContact(
    $payload: BusinessPartnerPortalCreatePartnerContactInput!
  ) {
    businessPartnerPortalCreatePartnerContact(payload: $payload) {
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePartnerContactByIdMutation,
  BusinessPartnerPortalUpdatePartnerContactByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePartnerContactById(
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerContactById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePartnerContactsMutation,
  BusinessPartnerPortalUpdatePartnerContactsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePartnerContacts(
    $payload: BusinessPartnerPortalUpdatePartnerContactsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerContacts(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePartnerContactByIdMutation,
  BusinessPartnerPortalDeletePartnerContactByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePartnerContactById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePartnerContactById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;

// Queries additionalApis
export const paginatePartnerContactTenantQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePartnerContactTenantQuery,
  BusinessPartnerPortalPaginatePartnerContactTenantQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePartnerContactTenant(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalPaginatePartnerContactTenant(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;
export const findByIdPartnerContactTenantQuery: TypedDocumentNode<
  BusinessPartnerPortalFindByIdPartnerContactTenantQuery,
  BusinessPartnerPortalFindByIdPartnerContactTenantQueryVariables
> = gql`
  query BusinessPartnerPortalFindByIdPartnerContactTenant(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalFindByIdPartnerContactTenant(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerContactFields
    }
  }
  ${businessPartnerPortalPartnerContactFields}
`;
// Mutation additionalApis
export const createPartnerContactTenantMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePartnerContactTenantMutation,
  BusinessPartnerPortalCreatePartnerContactTenantMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePartnerContactTenant(
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalCreatePartnerContactTenant(payload: $payload, constraint: $constraint)
  }
`;
export const updateByIdPartnerContactTenantMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateByIdPartnerContactTenantMutation,
  BusinessPartnerPortalUpdateByIdPartnerContactTenantMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateByIdPartnerContactTenant(
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateByIdPartnerContactTenant(payload: $payload, constraint: $constraint)
  }
`;
export const deleteByIdPartnerContactTenantMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteByIdPartnerContactTenantMutation,
  BusinessPartnerPortalDeleteByIdPartnerContactTenantMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteByIdPartnerContactTenant(
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteByIdPartnerContactTenant(payload: $payload, constraint: $constraint)
  }
`;
