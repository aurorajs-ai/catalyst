---
route: /o-auth/refresh-token
---

# Refresh Tokens

A refresh token lets an access be renewed without the person typing their credentials again. This screen shows the ones that exist, to review their status and cut them if needed. It is a read-only screen: the system creates them and they are not edited.

This screen follows the common behavior of lists: see [Lists](/manual/general.02-listados).

## View the refresh tokens

| Column | What it shows |
| --- | --- |
| **RowId** | Sequential number. |
| **AccessToken** | Access it is associated with. The header appears as an untranslated internal text. See [Access Tokens](/manual/o-auth.access-token). |
| **TokenHash** | A fingerprint of the token. The token value is neither stored nor shown. |
| **IsRevoked** | A check mark means it can no longer be used. |
| **ExpiresAt** | When it expires. |

Each time an access is renewed, a new refresh token is issued and the previous one is revoked, so one already used is of no use again. If someone tries to reuse a revoked one, every token of the same chain of renewals is revoked too.

## Cut a refresh token

1. In the row, open the three-dot menu and choose **Delete**.
2. Confirm in the confirmation dialog.

That renewal is no longer possible. This action cannot be undone; the person can sign in again if their account is still active.
