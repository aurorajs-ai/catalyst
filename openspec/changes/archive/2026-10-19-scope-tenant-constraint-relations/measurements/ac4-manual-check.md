# AC4 manual check: admin partner-contact list

Run on 2026-10-19 against `pnpm dev` in the T-241 worktree (backend 9083, frontend 4203), signed in as an admin account.
The partner-contact list has no route of its own; it is embedded in the business-partner edit view.

Each `BusinessPartnerPortalPaginatePartnerContacts` response body was captured in the browser (a GraphQL error still returns HTTP 200).

| Action | Statement sent | Result |
|---|---|---|
| Open business-partner edit (embedded list) | constraint `businessPartnerId eq`, `relations: tenant, businessPartner, account` in query and constraint | 1 row, no `errors` |
| Search `NIKE` | `or` over `tenant.name`, `businessPartner.tin`, `account.email` (nested relation objects) and own columns | 1 row, no `errors` |
| Sort by row id | `order: [{ field: 'rowId', dir: 'desc' }]` | no `errors` |
| Sort by tenant | `order: [{ field: 'tenant.name' }, { field: 'rowId' }]` | no `errors` |
| Sort by partner | `order: [{ field: 'businessPartner.tin' }, { field: 'rowId' }]` | no `errors` |
| Open the contact edit dialog | find-by-id, no relations | form populated, no `errors` |

No 400 and no error toast appeared. The edit dialog was closed without saving: the by-id save is covered by the e2e in `partner-contact-tenant-scoping.e2e-spec.ts` (`GraphQL update-by-id: the dialog payload without a constraint saves and persists the change` and `REST update-by-id: the dialog payload without a constraint saves and persists the change`). The bulk `update` endpoint is not reachable from the admin UI and has no in-scope case. Sorting by `account.email` is covered by the same e2e.
