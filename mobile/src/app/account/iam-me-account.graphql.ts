import { gql, type TypedDocumentNode } from '@apollo/client/core';
import type {
  CoreLangsQuery,
  CoreLangsQueryVariables,
  IamMeAccountPermissionsQuery,
  IamMeAccountPermissionsQueryVariables,
} from '../aurora.types';

export const mePermissionsQuery: TypedDocumentNode<
  IamMeAccountPermissionsQuery,
  IamMeAccountPermissionsQueryVariables
> = gql`
  query IamMeAccountPermissions {
    iamMeAccount {
      id
      dPermissions
      user {
        id
        langId
      }
    }
  }
`;

/** Apart from the account: `coreGetLangs` is non-null, so one failing field would drop the whole answer. */
export const langsQuery: TypedDocumentNode<CoreLangsQuery, CoreLangsQueryVariables> = gql`
  query CoreLangs {
    coreGetLangs {
      id
      iso6392
    }
  }
`;
