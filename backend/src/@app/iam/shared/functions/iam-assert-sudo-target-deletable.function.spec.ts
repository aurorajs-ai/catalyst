import type { IamAccount } from '@api/graphql.js';
import { IamPermissions } from '../index.js';
import { iamAssertSudoTargetDeletable } from './iam-assert-sudo-target-deletable.function.js';

const ROLE_SUDO = 'r5555555-r555-4555-8555-555555555555';
const sudoRole = { id: ROLE_SUDO, permissions: [{ name: IamPermissions.SUDO }] };
const caller = (all: string[]) => ({ dPermissions: { all } }) as unknown as IamAccount;
const target = (roleIds: string[]) =>
  ({ roles: roleIds.map((id) => ({ id })) }) as unknown as IamAccount;

describe('iamAssertSudoTargetDeletable', () => {
  it('loads the live roles of the target with their permissions through the given loader', async () => {
    const loadRoles = vi.fn().mockResolvedValue([sudoRole]);

    await iamAssertSudoTargetDeletable(
      target([ROLE_SUDO]),
      caller([IamPermissions.SUDO]),
      loadRoles,
    );

    expect(loadRoles).toHaveBeenCalledWith({
      where: { id: { in: [ROLE_SUDO] } },
      relations: { permissions: true },
    });
  });

  it('rejects a non-SUDO caller when the target roles grant SUDO', async () => {
    const loadRoles = vi.fn().mockResolvedValue([sudoRole]);

    await expect(
      iamAssertSudoTargetDeletable(target([ROLE_SUDO]), caller(['iam.user.delete']), loadRoles),
    ).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientPermissions' },
    });
  });

  it('rejects an undefined caller (system code) fail-closed', async () => {
    const loadRoles = vi.fn().mockResolvedValue([sudoRole]);

    await expect(
      iamAssertSudoTargetDeletable(target([ROLE_SUDO]), undefined, loadRoles),
    ).rejects.toMatchObject({ response: { translation: 'iam.error.insufficientPermissions' } });
  });

  it('allows a SUDO caller', async () => {
    const loadRoles = vi.fn().mockResolvedValue([sudoRole]);

    await expect(
      iamAssertSudoTargetDeletable(target([ROLE_SUDO]), caller([IamPermissions.SUDO]), loadRoles),
    ).resolves.toBeUndefined();
  });

  it('does not load roles when the target has none', async () => {
    const loadRoles = vi.fn();

    await iamAssertSudoTargetDeletable(target([]), caller([]), loadRoles);

    expect(loadRoles).not.toHaveBeenCalled();
  });
});
