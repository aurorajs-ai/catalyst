/**
 * Supplier-side write port: provisioning/deprovisioning of `IamAccount` +
 * `IamUser` pairs, needed by the `business-partner-portal` (BPP) contact
 * lifecycle transaction (design D5/D6).
 *
 * Write port: BPP has no domain vocabulary for "account" — it relays data
 * that semantically belongs to IAM. `provision` reuses the canonical GraphQL
 * input type verbatim (`IamCreateAccountInput` from `@api/graphql`, which
 * already carries the embedded `user` block) — no local near-duplicate
 * interface (HR-ACL-002).
 *
 * `provision` forwards `currentAccount` because `IamCreateAccountHandler.main`
 * requires it for its permission-escalation guard (compares the computed
 * `dPermissions` against the caller's `dPermissions.all`). The port does not
 * hide this parameter behind a default: which account plays "caller" for an
 * automated BPP provisioning flow is a policy decision that belongs to the
 * `business-partner-portal` provisioning service (group 2 of this change),
 * not to this pass-through adapter.
 *
 * `deprovision` deletes leaf-first (user, then account): `IamUser.accountId`
 * references `IamAccount` WITHOUT `onDelete: cascade`, so deleting the account
 * first would violate the FK.
 *
 * `syncAccount` (judgment-day follow-up — the `true→true` branch of
 * `syncAccountForPartnerContactUpdate` was a no-op; the spec says "SHALL
 * sincronizar"). Forwards `currentAccount` for the SAME reason as `provision`:
 * `IamUpdateAccountByIdHandler.main` requires it positionally for its
 * permission-escalation guard (only actually exercised when `roleIds`
 * changes — this port never sends `roleIds`, but the parameter is mandatory).
 *
 * `managedBy` (T-201, design D6): every method takes it as a REQUIRED trailing
 * parameter — the caller's own managing-module identity (a stable string
 * naming the module that owns the rows being written, e.g.
 * `business-partner-portal`). The adapter forwards it as
 * `handlerMeta.meta = { managedBy }` to every handler it calls (including
 * `IamDeleteUserByIdHandler` in `deprovision`, which checks it against the
 * `managedBy` of the user's account). No default value: a caller that forgets the
 * argument fails to compile at the call site that broke it, per
 * `iam-managed-by.function.ts`'s convention (`@app/iam/shared/functions/`) —
 * see that file's JSDoc for the full `meta.managedBy` contract.
 *
 * Port lives under `@bridges/iam/account/ports/` (supplier territory) — write
 * ports live in the supplier's territory per the cross-BC ports skill.
 *
 * See: openspec/changes/add-bpp-iam-provisioning/design.md — D5, D6;
 * openspec/changes/add-iam-managed-by/design.md — D6.
 */
import type { IamAccount, IamCreateAccountInput } from '@api/graphql.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** The subset of account+user attributes BPP ever needs to sync post-provisioning. */
export interface IamAccountSyncAttrs {
  name?: string;
  surname?: string;
  email?: string;
  /** Only supplied when the caller wants to RESET the password; omit to leave it untouched. */
  password?: string;
  /**
   * The account's direct tenant membership must follow a partner-contact move across partners
   * (BR-BPP-003) — omitting this field on a `true → true` move would leave the account a member
   * of the FORMER partner's tenant only. Only supplied when the caller detected an actual tenant
   * change; omit to leave the account's tenant membership untouched.
   */
  tenantId?: string;
}

export interface IIamAccountProvisioner {
  /**
   * Creates an `IamAccount` + embedded `IamUser` in one step. Threads
   * `options` (carrying the Drizzle transaction) into the underlying handler
   * so the write joins the caller's transaction.
   */
  provision(
    input: IamCreateAccountInput,
    currentAccount: IamAccount,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<IamAccount>;

  /**
   * Syncs `email`/`username` on the `IamAccount` and `name`/`surname`/
   * `password` on its linked `IamUser` — only the fields present in `attrs`
   * are touched (the underlying handler diffs against the persisted row, so
   * omitted/unchanged fields are safe no-ops). `username` is set to the SAME
   * value as `email` whenever `email` is supplied, mirroring how `provision`
   * derives `username` from the contact's email at creation time.
   */
  syncAccount(
    accountId: string,
    attrs: IamAccountSyncAttrs,
    currentAccount: IamAccount,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<void>;

  /**
   * Deletes the `IamUser` identified by `userId`, then the `IamAccount`
   * identified by `accountId` — in that order (leaf-first, FK has no
   * cascade). Threads `options` (carrying the Drizzle transaction).
   */
  deprovision(
    accountId: string,
    userId: string,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<void>;
}
