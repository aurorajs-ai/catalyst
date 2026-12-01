import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { toolsAssertTableViewReadPermission } from './tools-assert-table-view-read-permission.function.js';
import { type ToolsTableViewAccount } from './tools-table-view-account.types.js';

const account = (all: string[]): ToolsTableViewAccount => ({
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  dPermissions: { all },
  tenants: [],
  dAncestorTenants: [],
});

describe('toolsAssertTableViewReadPermission', () => {
  it('passes when the account holds the permission derived from the tableId', () => {
    expect(() =>
      toolsAssertTableViewReadPermission(account(['iam.tag.get']), 'iam.tag.list'),
    ).not.toThrow();
  });

  it('refuses with a 403 when the permission is missing', () => {
    expect(() =>
      toolsAssertTableViewReadPermission(account(['iam.role.get']), 'iam.tag.list'),
    ).toThrow(ForbiddenException);
  });

  it('does not exempt iam.sudo', () => {
    expect(() => toolsAssertTableViewReadPermission(account(['iam.sudo']), 'iam.tag.list')).toThrow(
      ForbiddenException,
    );
  });

  it('refuses a malformed tableId with a 400 before reading permissions', () => {
    expect(() => toolsAssertTableViewReadPermission(account(['iam.tag.get']), 'iam.tag')).toThrow(
      BadRequestException,
    );
  });

  it('refuses when the principal carries no permission list', () => {
    const noPermissions = {
      ...account([]),
      dPermissions: undefined,
    } as unknown as ToolsTableViewAccount;

    expect(() => toolsAssertTableViewReadPermission(noPermissions, 'iam.tag.list')).toThrow(
      ForbiddenException,
    );
  });
});
