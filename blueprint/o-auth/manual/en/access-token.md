---
route: /o-auth/access-token
---

# Access Tokens

Every time a person or a service signs in through OAuth, an access is recorded. This screen shows those records, to know who has a current access and to cut it if needed. It is a read-only screen: the system creates the accesses and they are not edited.

This screen follows the common behavior of lists: see [Lists](/manual/general.02-listados).

## View the accesses

The list shows one row per access, with these columns:

| Column | What it shows |
| --- | --- |
| **Row ID** | Sequential number of the access. |
| **Client** | Client it was issued with. The header appears as an untranslated internal text. |
| **Revoked** | A check mark means the access is already revoked; a dash means it is still current. |
| **Expires At** | When the access expires. |
| **RefreshToken** | Identifier of the associated refresh token, if any. See [Refresh Tokens](/manual/o-auth.refresh-token). |

An access shows as revoked when the application revokes it, or when the person's account is deactivated or its password is changed. Expired accesses are removed automatically after a while.

## Cut an access

1. In the access row, open the three-dot menu and choose **Delete**.
2. Confirm in the confirmation dialog.

The access stops being valid on the next request it makes. This action cannot be undone; the person can sign in again if their account is still active. To cut every access of a person, deactivate their account: see [Accounts](/manual/iam.account).

## See the accesses on the dashboard

Two widgets show this data and are added like any other widget (see [Add a widget](/manual/dashboard.layout#dashboard.layout.add-a-widget)). They only appear in the catalog if your account can view accesses.

- **Issued access tokens** (**KPIs** tab): the number of recorded accesses.
- **Recent access tokens** (**Tables** tab): the latest 10 accesses with their status and expiry. The widget links to this screen.
