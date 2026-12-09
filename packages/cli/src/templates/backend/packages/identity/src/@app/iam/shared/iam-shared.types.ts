/**
 * Permission map for an IAM account, keyed by role id with `all` as the
 * deduplicated union of every permission across the assigned roles. The
 * shape mirrors the denormalized `IamAccount.dPermissions` column for fast
 * authorization checks.
 */
export interface AccountPermissions {
  all: string[];
  [roleId: string]: string[];
}

/**
 * Well-known permission identifiers consumed by orchestration handlers.
 * `SUDO` lets a caller bypass the "no privilege escalation" checks: roles,
 * tenant scope and `hasAddChildTenants`. `iam.seed.ts` seeds `iam.sudo`, so
 * the bootstrap seeder grants it to the administrator role like every other
 * seeded permission. Any other role receives it only by explicit assignment.
 */
export const IamPermissions = {
  SUDO: 'iam.sudo',
} as const;
