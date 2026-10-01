/**
 * Hub's outward-facing write port for the IAM bounded-context BC.
 *
 * Provides per-row create/find/delete operations needed by the HUB registration
 * and deprovisioning transactions. Boot-time registration of a bounded context's
 * own bounded context goes through a `BoundedContextDeclaration`, not a port: this
 * port covers the runtime rows hub creates and deletes in its own transaction.
 *
 * Write port: hub has no domain vocabulary for "bounded context" — it relays
 * data that semantically belongs to IAM. DTOs reuse canonical upstream types.
 *
 * Port lives under `@bridges/iam/bounded-context/ports/` (supplier territory).
 *
 * See: openspec/changes/add-hub-per-app-access-permission/design.md — D2b
 */
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

export interface IamBoundedContextWriterInput {
  id: string;
  name: string;
  root: string;
  sort: number;
  isActive: boolean;
}

export interface IIamBoundedContextWriter {
  /**
   * Creates a single IAM bounded context for a satellite app.
   * Threads `options` (carrying the Sequelize transaction) into the repository
   * insert so the write joins the caller's transaction.
   */
  createForApp(input: IamBoundedContextWriterInput, options: RepositoryOptions): Promise<void>;

  /**
   * Looks up a bounded context by name and returns its `id`, or `null` if not found.
   * Used by the namespace-collision guard and the idempotent migration seeder.
   * `options` is optional (reads may run outside a transaction).
   */
  findIdByName(name: string, options?: RepositoryOptions): Promise<string | null>;

  /**
   * Resolves the bounded context id by name, then deletes the row by id.
   * Threads `options` (carrying the Sequelize transaction).
   * No-op when the bounded context does not exist.
   * NOTE: the caller (deprovision handler) is responsible for deleting dependent
   * permission rows BEFORE calling this method (permission then bc, leaf-first order).
   */
  deleteByName(name: string, options: RepositoryOptions): Promise<void>;
}
