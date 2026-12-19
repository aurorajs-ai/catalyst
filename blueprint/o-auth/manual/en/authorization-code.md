---
route: /o-auth/authorization-code
---

# Authorization codes

When a person signs in to an application, the system creates an authorization code: a single-use permission with a very short life that the application exchanges for its access. This screen shows those codes, to review the sign-in. The system creates and consumes them: there is no need to create or change them by hand.

This screen follows the common behavior of lists: see [Lists](/manual/general.02-listados). In the menu it appears as **AuthorizationCodes**.

## View the codes

| Column | What it shows |
| --- | --- |
| **RowId** | Sequential number. |
| **Code** | The code. |
| **Client** | Client it was issued for. The header appears as an untranslated internal text. |
| **RedirectUri** | Address the user returned to. |
| **Scopes** | Scopes that were requested. |
| **CodeChallenge** and **CodeChallengeMethod** | Check the application presents to exchange the code. |
| **ExpiresAt** | When it expires. An expired code can no longer be exchanged. |
| **IsUsed** | A check mark means it was already exchanged. A code can only be exchanged once. |

Used or expired codes are not removed automatically: you can remove them from the list with **Delete**, see [Delete a row](/manual/general.02-listados#general.02-listados.delete-a-row). A code that still has refresh tokens cannot be deleted: the screen warns that the authorization code has refresh tokens and cannot be deleted, and the code stays in the list.

If the same application presents, with correct data, a code that was already exchanged, the system closes the session that was opened with it.
