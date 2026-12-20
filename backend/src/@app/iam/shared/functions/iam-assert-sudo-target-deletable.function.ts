import type { IamAccount, IamRole } from '@api/graphql.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException } from '@nestjs/common';
import { IamPermissions } from '../iam-shared.types.js';
import { iamCreatePermissionsFromRoles } from './iam-create-permissions-from-roles.function.js';

/**
 * Only a SUDO caller may delete an account that holds SUDO, or the user that logs into it.
 * SUDO is read from the target's LIVE roles, not its `dPermissions` snapshot: editing a role never
 * recomputes the snapshot of its accounts, and the roles are what the next token grants. An
 * undefined caller (system code) counts as non-SUDO. `loadRoles` lets the handler read the roles
 * inside its own transaction.
 *
 * @rule BR-IAM-ACCOUNT-018
 */
export async function iamAssertSudoTargetDeletable(
  target: IamAccount,
  currentAccount: IamAccount | undefined,
  loadRoles: (query: QueryStatement) => Promise<IamRole[]>,
): Promise<void> {
  const targetRoleIds = (target.roles ?? [])
    .filter((role): role is IamRole => role !== null && role !== undefined)
    .map((role) => role.id);
  const targetRoles =
    targetRoleIds.length > 0
      ? await loadRoles({
          where: { id: { in: targetRoleIds } },
          relations: { permissions: true },
        } satisfies QueryStatement)
      : [];
  const targetIsSudo = iamCreatePermissionsFromRoles(targetRoles).all.includes(IamPermissions.SUDO);
  const callerIsSudo = (currentAccount?.dPermissions as { all?: string[] })?.all?.includes(
    IamPermissions.SUDO,
  );

  if (targetIsSudo && !callerIsSudo) {
    throw new ConflictException({
      statusCode: 401,
      message: 'Insufficient permissions to delete an account that holds SUDO',
      translation: 'iam.error.insufficientPermissions',
    });
  }
}
