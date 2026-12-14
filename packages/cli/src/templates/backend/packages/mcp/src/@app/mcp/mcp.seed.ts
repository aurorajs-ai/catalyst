// Hand-written IAM seed for the `mcp` package. NOT `@aurora-catalyst-generated`: the package has no
// aggregates and no `blueprint/mcp/*.module.yaml` (same shape as `storage-account.seed.ts`).
// `roleIds: []` on purpose: this seed grants `mcp.access` to no role. The bootstrap Administrator role
// still receives it, as it receives every permission (`IamBootstrapSeeder`); any other role gets it
// only by manual assignment in the IAM panel.
// Ids are uuidv5(name, '3eb6ecd7-2f06-4d41-934c-3f813c96982a'), the namespace of `iam.sudo`.
import { MCP_ACCESS_PERMISSION } from './domain/mcp-access-permission.js';

export const boundedContexts = [
  {
    id: 'b6251487-703d-50ff-9833-e7b3d3dbec19',
    name: 'Mcp',
    root: 'mcp',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: '6b6d4606-cf8c-5581-98fb-4c976ddabb9a',
    name: MCP_ACCESS_PERMISSION,
    boundedContextId: 'b6251487-703d-50ff-9833-e7b3d3dbec19',
    roleIds: [],
  },
];
