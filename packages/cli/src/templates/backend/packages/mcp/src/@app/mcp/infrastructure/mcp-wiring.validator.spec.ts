import type { McpConfiguration, McpModuleEntry } from '../domain/index.js';
import { McpWiringValidator } from './mcp-wiring.validator.js';

const CONFIGURATION = {} as McpConfiguration;
const ENTRY: McpModuleEntry = {
  aggregateName: 'IamAccount',
  description: 'Accounts.',
  id: 'iam/account',
  paginateOperation: 'iamPaginateAccounts',
  permission: 'iam.account.get',
};

describe('McpWiringValidator', () => {
  it('fails the boot naming the entry whose field schema is not registered', () => {
    expect(() => new McpWiringValidator(CONFIGURATION, [ENTRY], {})).toThrow(
      /iam\/account.*IamAccount/s,
    );
  });

  it('accepts entries whose aggregate is in the registry', () => {
    expect(() => new McpWiringValidator(CONFIGURATION, [ENTRY], { IamAccount: [] })).not.toThrow();
  });

  it('checks nothing while the MCP resource is not declared', () => {
    expect(() => new McpWiringValidator(undefined, [ENTRY], {})).not.toThrow();
  });
});
