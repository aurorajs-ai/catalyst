import gql from 'graphql-tag';

export const oAuthCreateToken = gql`
  mutation oAuthCreateToken($payload: OAuthCreateTokenInput!) {
    oAuthCreateToken(payload: $payload) {
      accessToken
      refreshToken
    }
  }
`;

export const oAuthRevokeToken = gql`
  mutation oAuthRevokeToken($payload: OAuthRevokeTokenInput!) {
    oAuthRevokeToken(payload: $payload)
  }
`;

// Note: `oAuthCreateImpersonalizeCredentials` was removed here — it had no backend counterpart
// (no `impersonalize`/`impersonate` mutation exists anywhere in the schema) and no frontend
// consumer. It was dead, unreachable code that `graphql:types` validation now catches.
//
// `iamForgotPasswordUserMutation`/`iamResetPasswordUserMutation` were ALSO removed here — they
// duplicated the `IamForgotPasswordUser`/`IamResetPasswordUser` operation names now emitted by the
// GENERATED `iam/user` module (its `additionalApis` config), which is validated correct against the
// schema and already has zero consumers here (both were unused stubs — see
// `authentication-aurora-adapter.service.ts`'s `forgotPassword`/`resetPassword` TODOs). When those
// TODOs get implemented, import `forgotPasswordUserMutation`/`resetPasswordUserMutation` from
// `iam/user/data-access/user.graphql` instead of redeclaring them here.
