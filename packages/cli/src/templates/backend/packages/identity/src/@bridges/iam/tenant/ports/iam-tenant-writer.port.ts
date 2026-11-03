/**
 * Supplier-side write port: per-row create/update/delete of `IamTenant` rows,
 * needed by the `business-partner-portal` (BPP) provisioning transaction.
 *
 * Write port: BPP has no domain vocabulary for "tenant" — it relays data that
 * semantically belongs to IAM. `create` reuses the canonical GraphQL input type
 * verbatim (`IamCreateTenantInput` from `@api/graphql`) — no local
 * near-duplicate interface (HR-ACL-001).
 *
 * `update` accepts the mutable subset of `IamUpdateTenantByIdInput` BPP's
 * nested `tenant` group can actually carry — `name`/`code`/`isActive` (design
 * D4; the legacy form and the spec allow editing all three, not just `name`).
 * Widened from the original name-only `updateName` (add-bpp-iam-provisioning
 * group 3 follow-up) once the spec's literal "name/code/isActive" requirement
 * was confirmed as a real gap, not scope creep — `IamUpdateTenantByIdHandler`
 * already runs `Obj.diff` against the persisted row internally, so passing
 * unchanged fields alongside changed ones is a safe no-op at the write layer.
 *
 * `managedBy` (T-201, design D6): every method takes it as a REQUIRED trailing
 * parameter — the caller's own managing-module identity (a stable string
 * naming the module that owns the rows being written, e.g.
 * `business-partner-portal`). The adapter forwards it as
 * `handlerMeta.meta = { managedBy }` to every handler it calls. No default
 * value: a caller that forgets the argument fails to compile at the call site
 * that broke it, per `iam-managed-by.function.ts`'s convention
 * (`@app/iam/shared/functions/`) — see that file's JSDoc for the full
 * `meta.managedBy` contract.
 *
 * Port lives under `@bridges/iam/tenant/ports/` (supplier territory) — write
 * ports live in the supplier's territory per the cross-BC ports skill.
 *
 * See: openspec/changes/add-bpp-iam-provisioning/design.md — D3;
 * openspec/changes/add-iam-managed-by/design.md — D6.
 */
import type { IamCreateTenantInput, IamUpdateTenantByIdInput } from '@api/graphql.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** The subset of `IamUpdateTenantByIdInput` BPP's `tenant` group can edit. */
export type IamTenantWriterUpdateAttrs = Pick<
  IamUpdateTenantByIdInput,
  'name' | 'code' | 'isActive'
>;

export interface IIamTenantWriter {
  /**
   * Creates a single IAM tenant. Threads `options` (carrying the Drizzle
   * transaction) into the underlying handler so the write joins the caller's
   * transaction.
   */
  create(input: IamCreateTenantInput, options: RepositoryOptions, managedBy: string): Promise<void>;

  /**
   * Updates `name`/`code`/`isActive` on an existing IAM tenant. Threads
   * `options` (carrying the Drizzle transaction). Unchanged fields are safe
   * to pass through — the underlying handler diffs against the persisted row.
   */
  update(
    id: string,
    attrs: IamTenantWriterUpdateAttrs,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<void>;

  /**
   * Deletes an IAM tenant by id. Threads `options` (carrying the Drizzle
   * transaction). The caller is responsible for deprovisioning dependent
   * accounts BEFORE calling this method (leaf-first order).
   */
  deleteById(id: string, options: RepositoryOptions, managedBy: string): Promise<void>;
}
