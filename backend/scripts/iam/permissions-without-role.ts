/**
 * Read-only diagnostic: which seeded IAM permissions have NO role assigned yet, grouped by
 * bounded context. `iam.seed.ts` deliberately seeds every permission with `roleIds: []` —
 * assigning a permission to a role is a MANUAL step in the IAM panel (see
 * `backend/src/@app/iam/iam.seed.ts`). Nobody enforces that the step actually happens: the
 * measured incident was a bounded context shipping three changes with all 88 permissions
 * unassigned, so its whole sidebar section stayed invisible (nav is filtered by the BC's
 * `<bc>.access` permission) because every verification used direct URLs instead of the panel.
 * This script makes the gap visible.
 *
 * This script NEVER writes to the database — it only reads `iam_permission`,
 * `iam_bounded_context`, and the `iam_permission_role` pivot. It reuses
 * `groupIamPermissionsWithoutRoleByBoundedContext` from
 * @app/iam/permission/application/get-permissions-without-role/iam-get-permissions-without-role.handler
 * for the "no role assigned" decision, so the script and the handler (Piece 1, covered by its
 * own `.spec.ts`) can never disagree about what counts as unassigned.
 *
 * Bootstrap follows `scripts/db/migrate.ts`: no Nest application (the full DI graph — Drizzle
 * connection + criteria translator + auditing runner the real repository needs — is more than
 * a read-only diagnostic justifies), a hand-parsed `.env` (no `dotenv` dependency in
 * `backend/`), and a plain `pg` Pool + `drizzle-orm/node-postgres`. Queried directly against
 * the real Drizzle table objects (not raw SQL strings) so column renames are still caught by
 * the type checker.
 *
 * Invocation (no npm script — see the task's package.json constraint): from `backend/`,
 *   pnpm exec tsx scripts/iam/permissions-without-role.ts
 */
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';

import { iamBoundedContextTable } from '@app/iam/bounded-context/index.js';
import { iamPermissionRoleTable } from '@app/iam/permission-role/index.js';
import {
  groupIamPermissionsWithoutRoleByBoundedContext,
  type IamPermissionWithRolesAndBoundedContext,
} from '@app/iam/permission/application/get-permissions-without-role/iam-get-permissions-without-role.handler.js';
import { iamPermissionTable } from '@app/iam/permission/index.js';

const BACKEND_ROOT = join(import.meta.dirname, '..', '..');

/**
 * Minimal `.env` loader, copied from `scripts/db/migrate.ts` — same file, same rationale
 * (no `dotenv` dependency installed in `backend/`, existing `process.env` wins).
 */
function loadEnvFile(envPath: string): void {
  if (!existsSync(envPath)) {
    return;
  }

  const lines = readFileSync(envPath, 'utf-8').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    const isQuoted = /^['"]/.test(value);
    if (!isQuoted) {
      const inlineCommentIndex = value.indexOf(' #');
      if (inlineCommentIndex !== -1) {
        value = value.slice(0, inlineCommentIndex).trim();
      }
    }
    value = value.replace(/^['"]|['"]$/g, '');

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function printReport(
  groups: ReturnType<typeof groupIamPermissionsWithoutRoleByBoundedContext>,
): void {
  const total = groups.reduce((sum, group) => sum + group.permissionNames.length, 0);

  if (total === 0) {
    console.log(
      '[iam:permissions-without-role] Every seeded permission has at least one role assigned.',
    );
    return;
  }

  console.log(`[iam:permissions-without-role] ${total} permission(s) with NO role assigned:\n`);
  for (const group of groups) {
    console.log(`  ${group.boundedContextName} (${group.permissionNames.length}):`);
    for (const permissionName of group.permissionNames) {
      console.log(`    - ${permissionName}`);
    }
  }

  console.log(
    '\n[iam:permissions-without-role] Remediation: (a) assign these in the IAM panel — open the ' +
      'role\'s detail, the "Link" dialog, and use the page-size selector\'s "All" option to select ' +
      'every pending permission at once. (b) After assigning, the affected accounts must sign out ' +
      'and sign in again: `dPermissions` is a denormalised snapshot recomputed only when the token ' +
      'is issued, by design (see openspec/specs/account-loader-permission-refresh).',
  );
}

async function main(): Promise<void> {
  loadEnvFile(join(BACKEND_ROOT, '.env'));

  const pool = new Pool({
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: Number(process.env.DATABASE_PORT ?? 5432),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_SCHEMA ?? '',
  });
  const db = drizzle({ client: pool });

  try {
    // LEFT JOIN so a permission with zero pivot rows still surfaces (roleId comes back NULL),
    // instead of being silently dropped like an INNER JOIN would drop it.
    const rows = await db
      .select({
        permissionName: iamPermissionTable.name,
        boundedContextName: iamBoundedContextTable.name,
        roleId: iamPermissionRoleTable.roleId,
      })
      .from(iamPermissionTable)
      .leftJoin(
        iamBoundedContextTable,
        eq(iamPermissionTable.boundedContextId, iamBoundedContextTable.id),
      )
      .leftJoin(
        iamPermissionRoleTable,
        eq(iamPermissionTable.id, iamPermissionRoleTable.permissionId),
      );

    // Fold the (permission, role) row pairs back into one entry per permission with its
    // roles collected — the shape groupIamPermissionsWithoutRoleByBoundedContext expects,
    // matching what the eager-loaded `roles` relation gives the handler in Piece 1.
    const permissionsByName = new Map<string, IamPermissionWithRolesAndBoundedContext>();
    for (const row of rows) {
      const existing = permissionsByName.get(row.permissionName);
      const permission: IamPermissionWithRolesAndBoundedContext = existing ?? {
        name: row.permissionName,
        boundedContext: { name: row.boundedContextName ?? undefined },
        roles: [],
      };
      if (row.roleId) {
        (permission.roles as unknown[]).push(row.roleId);
      }
      permissionsByName.set(row.permissionName, permission);
    }

    const groups = groupIamPermissionsWithoutRoleByBoundedContext(
      Array.from(permissionsByName.values()),
    );
    printReport(groups);

    // Non-zero exit on ANY unassigned permission — this is what lets a future CI/deploy
    // pipeline wire this script in as a gate (same convention as `scripts/db/check.ts`'s
    // drift gate), instead of only ever being read by a human who remembered to run it.
    const total = groups.reduce((sum, group) => sum + group.permissionNames.length, 0);
    process.exitCode = total === 0 ? 0 : 1;
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error('[iam:permissions-without-role] Failed:', error);
  process.exitCode = 1;
});
