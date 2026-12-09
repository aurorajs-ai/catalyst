import { toolsTableViewOwnershipConstraint } from './tools-table-view-ownership-constraint.function.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('toolsTableViewOwnershipConstraint', () => {
  it('limits an ordinary account to the views it owns', () => {
    expect(
      toolsTableViewOwnershipConstraint({ id: ACCOUNT_ID, dPermissions: { all: ['iam.tag.get'] } }),
    ).toEqual({ where: { ownerAccountId: { eq: ACCOUNT_ID } } });
  });

  it('adds every shared view for iam.sudo, never the personal views of others', () => {
    expect(
      toolsTableViewOwnershipConstraint({ id: ACCOUNT_ID, dPermissions: { all: ['iam.sudo'] } }),
    ).toEqual({
      where: { or: [{ ownerAccountId: { eq: ACCOUNT_ID } }, { isShared: { eq: true } }] },
    });
  });
});
