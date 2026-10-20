import { EnvironmentInjector, inject, runInInjectionContext, Service } from '@angular/core';
import { mutateDelete, mutateInsert } from '@aurora';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { lastValueFrom, map } from 'rxjs';
import { deleteMutation, getQuery, insertMutation } from '../../permission-role/data-access';
import { paginationQuery } from '../../permission/data-access';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface RolePermissionsImportResult {
  added: number;
  removed: number;
  missing: number;
}

export class NoKnownPermissionsError extends Error {
  constructor() {
    super('None of the imported permission ids exist in this environment');
  }
}

/** Returns the unique ids of a clipboard holding a non-empty JSON array of UUIDs, else null. */
export function parsePermissionIds(text: string): string[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return null;
  if (!parsed.every((id) => typeof id === 'string' && UUID_PATTERN.test(id))) return null;
  return [...new Set(parsed as string[])];
}

@Service()
export class RolePermissionsTransfer {
  private readonly injector = inject(EnvironmentInjector);
  private readonly apollo = inject(Apollo);

  // the mutation fetchers call inject() when invoked, so they need an injection context
  private run<T>(fn: () => T): T {
    return runInInjectionContext(this.injector, fn);
  }

  async readPermissionIds(roleId: string): Promise<string[]> {
    // errorPolicy 'none' makes a GraphQL error reject; the app default ('all') would resolve
    // without data and a failed read would look like "the role has no permissions".
    const links = await lastValueFrom(
      this.apollo
        .query({
          query: getQuery,
          variables: { query: { where: { roleId: { eq: roleId } } } },
          errorPolicy: 'none',
        })
        .pipe(map((result) => result.data?.objects ?? [])),
    );
    return links.flatMap((link) => (link ? [link.permissionId] : []));
  }

  /**
   * Replaces the role's permissions with `incomingIds`. The insert runs BEFORE the delete: if it
   * fails the delete never happens, so the role is never left without permissions.
   */
  async importPermissions(
    roleId: string,
    incomingIds: string[],
  ): Promise<RolePermissionsImportResult> {
    const current = await this.readPermissionIds(roleId);

    // An id unknown in this environment would fail the whole insert on the pivot foreign key.
    // errorPolicy 'none' for the same reason as readPermissionIds: a failed check must not
    // look like "none of the ids exist".
    const page = await lastValueFrom(
      this.apollo.query({
        query: paginationQuery,
        variables: {
          query: { where: { id: { in: incomingIds } }, limit: incomingIds.length },
        },
        errorPolicy: 'none',
      }),
    );
    const rows = page.data?.pagination?.rows ?? [];
    const known = new Set(rows.map((row) => row.id));
    const incoming = incomingIds.filter((id) => known.has(id));
    const missing = incomingIds.length - incoming.length;

    if (incoming.length === 0) throw new NoKnownPermissionsError();

    const toAdd = incoming.filter((id) => !current.includes(id));
    const toRemove = current.filter((id) => !incoming.includes(id));

    if (toAdd.length > 0) {
      await lastValueFrom(
        this.run(() =>
          mutateInsert(
            insertMutation,
            toAdd.map((permissionId) => ({ permissionId, roleId })),
          ),
        ),
      );
    }

    if (toRemove.length > 0) {
      // widened to DocumentNode: the generated variables type marks `query` optional, which
      // mutateDelete's generic constraint rejects (useGraphqlDelete passes it the same way)
      const deleteDocument: DocumentNode = deleteMutation;
      await lastValueFrom(
        this.run(() =>
          mutateDelete(deleteDocument, {
            where: { and: [{ roleId: { eq: roleId } }, { permissionId: { in: toRemove } }] },
          }),
        ),
      );
    }

    return { added: toAdd.length, removed: toRemove.length, missing };
  }
}
