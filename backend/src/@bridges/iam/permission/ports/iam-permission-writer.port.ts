/**
 * Hub's outward-facing write port for the IAM permission BC.
 *
 * Provides per-row create/find/delete/attach operations needed by the HUB
 * registration and deprovisioning transactions. Boot-time registration of a
 * bounded context's own permissions goes through a `BoundedContextDeclaration`,
 * not a port: this port covers the runtime rows hub creates and deletes in its
 * own transaction.
 *
 * Write port: hub has no domain vocabulary for "permission" — it relays data
 * that semantically belongs to IAM. DTOs reuse canonical upstream types
 * (`RepositoryOptions` from `@aurorajs.dev/core-back`). No local near-duplicate
 * interfaces; no double-cast patterns.
 *
 * Port lives under `@bridges/iam/permission/ports/` (supplier territory) —
 * write ports live in the supplier's territory per the cross-BC ports skill.
 *
 * See: openspec/changes/add-hub-per-app-access-permission/design.md — D2a
 */
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

export interface IamPermissionWriterInput {
  id: string;
  name: string;
  boundedContextId: string;
}

export interface IIamPermissionWriter {
  /**
   * Creates a single IAM permission tied to the given bounded context.
   * Threads `options` (carrying the Sequelize transaction) into the repository
   * insert so the write joins the caller's transaction.
   */
  createForBoundedContext(
    input: IamPermissionWriterInput,
    options: RepositoryOptions,
  ): Promise<void>;

  /**
   * Looks up a permission by name and returns its `id`, or `null` if not found.
   * Used by the namespace-collision guard and the idempotent migration seeder.
   * `options` is optional (reads may run outside a transaction).
   */
  findIdByName(name: string, options?: RepositoryOptions): Promise<string | null>;

  /**
   * Removes `permission_role` pivot rows for the permission FIRST, then the
   * permission row itself — leaf-first deletion order prevents FK violations.
   * Threads `options` (carrying the Sequelize transaction) through both deletes.
   * No-op when the permission does not exist.
   */
  deleteByName(name: string, options: RepositoryOptions): Promise<void>;

  /**
   * Attaches a permission to a role by inserting the `permission_role` pivot row.
   * Idempotent: checks for an existing pivot before inserting (find-then-insert-missing).
   * Best-effort no-op when the role is absent (non-bootstrap environments) — registration
   * must not be coupled to the bootstrap admin existing (see design D3, Risk R3).
   * Threads `options` (carrying the Sequelize transaction).
   */
  attachToRole(permissionId: string, roleId: string, options: RepositoryOptions): Promise<void>;

  /**
   * Attaches a permission to the bootstrap Administrator role. Intent method on
   * top of `attachToRole` that hardcodes the target role, so consumers (e.g.
   * HubCreateAppHandler) never need to know or import the bootstrap role id —
   * that constant is IAM's own concern, resolved supplier-side by the adapter.
   * Same best-effort, no-op-if-role-absent semantics as `attachToRole`.
   */
  attachToBootstrapAdminRole(permissionId: string, options: RepositoryOptions): Promise<void>;
}
