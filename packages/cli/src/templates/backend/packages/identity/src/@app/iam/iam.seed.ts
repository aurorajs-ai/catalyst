/**
 * @aurora-catalyst-generated
 * @source blueprint/iam
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { IAM_TWO_FACTOR_REQUIRED_KEY } from './shared/iam-two-factor.constants.js';

export const boundedContexts = [
  {
    id: '43bf8c22-0049-5919-8a79-cc76f87691be',
    name: 'Iam',
    root: 'iam',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: '61a21938-be3f-5fb3-85ce-a97df7f7956c',
    name: 'iam.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    // uuidv5('iam.sudo', '3eb6ecd7-2f06-4d41-934c-3f813c96982a'). Hand-written: the YAML has no key
    // for a non-CRUD permission, and regen only appends module blocks, so this entry survives it.
    id: 'b2c358d9-c9bf-5080-a9b1-bf11d899c9cd',
    name: 'iam.sudo',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },

  /* #region iam.user */
  {
    id: '203f87c8-9c88-5511-9fde-bed04215f8fb',
    name: 'iam.user.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '24dbfdbc-2804-5a6b-b73e-1827f8620f97',
    name: 'iam.user.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '26522d27-c30c-5cf0-a7ea-a54fc451dc83',
    name: 'iam.user.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '5dad28ef-e5eb-5635-a8b8-e2696d051204',
    name: 'iam.user.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'fdc64472-b636-5af4-857e-1796c3070d5e',
    name: 'iam.user.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '650a6d06-b3aa-5dc0-afd4-9b87033c04fa',
    name: 'iam.user.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.user */

  /* #region iam.account */
  {
    id: '53f79ae3-d6ae-5a2d-ae67-09e904a18e93',
    name: 'iam.account.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'f714bd9f-9c18-596e-a469-b4e80fae986a',
    name: 'iam.account.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '22f3e982-d44b-5be3-be2a-5481e15a4528',
    name: 'iam.account.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'd0fdcb79-9369-5bd0-aa4c-5dd228c4c5bd',
    name: 'iam.account.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'c87f342e-cfb2-56bf-a065-a449abc3c5c8',
    name: 'iam.account.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '5837791b-cc9b-587b-beb6-b6e1a58e0aac',
    name: 'iam.account.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    // uuidv5('iam.account.resetTwoFactor', '3eb6ecd7-2f06-4d41-934c-3f813c96982a').
    // roleIds: [] is deliberate: the reset ships inert until an administrator assigns it to a
    // role in the IAM panel; iam.account.update does not grant it.
    id: '35008e73-2d56-5823-b32e-8e3dacbc95bc',
    name: 'iam.account.resetTwoFactor',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.account */

  /* #region iam.boundedContext */
  {
    id: 'cae7babd-5866-5849-bd23-e66fb60df0e6',
    name: 'iam.boundedContext.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '0dc95f53-9b30-5653-b2a9-a9070641cf30',
    name: 'iam.boundedContext.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '4b2862cb-fff4-58e2-8806-32462ac38a40',
    name: 'iam.boundedContext.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '5f3ff092-f9f0-5323-937a-7abcff6cf5ed',
    name: 'iam.boundedContext.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '9a40c833-dd99-52f5-8c65-4e237f76cfc6',
    name: 'iam.boundedContext.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'dcb9e01f-04d4-56fb-ac9e-0802ce5a2cc4',
    name: 'iam.boundedContext.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.boundedContext */

  /* #region iam.permission */
  {
    id: '7dfaee7a-fa8d-5e1a-9e41-4dc3f0bd1005',
    name: 'iam.permission.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '5d18d5c7-fae1-5826-9625-b4a8956e7073',
    name: 'iam.permission.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '2c7b4adb-f684-50ec-b77b-ce40c8759b01',
    name: 'iam.permission.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'f732e7c7-33da-538a-a4dc-19cf8afe5ff6',
    name: 'iam.permission.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '96dd7a94-8a04-5690-a744-7db484771c40',
    name: 'iam.permission.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '71d24520-4d7d-5ed3-b2d6-edd6e2c9976c',
    name: 'iam.permission.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.permission */

  /* #region iam.role */
  {
    id: '01a49d40-c60f-5a8c-a302-590c5914bf6d',
    name: 'iam.role.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'ce014de6-79ca-576b-a4cc-b0642c20d572',
    name: 'iam.role.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'd5a37dda-f688-5376-8a46-a3f104d873a7',
    name: 'iam.role.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'e232b421-88a9-50b5-83df-fb3871e99625',
    name: 'iam.role.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '7a618dd1-1801-54e0-9985-21a24bf0b20e',
    name: 'iam.role.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '8209721b-37aa-57e6-91f8-36d23197a58c',
    name: 'iam.role.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.role */

  /* #region iam.permissionRole */
  {
    id: '869a8853-0aaa-531a-ae8e-a8cf4f353955',
    name: 'iam.permissionRole.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '3fa3d04c-fa0c-5102-b9d9-c3ba1c96423c',
    name: 'iam.permissionRole.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '68de3bc7-40c1-580d-9bc3-15e21f873262',
    name: 'iam.permissionRole.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'ccbff8f1-d6d5-5ec2-bcef-63727bdfd4a9',
    name: 'iam.permissionRole.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '545ebd7b-2beb-5503-8047-60100ca578fd',
    name: 'iam.permissionRole.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '618075db-3481-5fbb-9fe2-d0e1bd61ab24',
    name: 'iam.permissionRole.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.permissionRole */

  /* #region iam.tenant */
  {
    id: '6b29c844-5de1-56f2-8031-95dee98584b1',
    name: 'iam.tenant.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '5c99fa31-8b26-5367-bbf7-5e0780fa17df',
    name: 'iam.tenant.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '804a8910-c8b7-5367-9f1d-4fdd7f075cc1',
    name: 'iam.tenant.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'a83a0240-a30b-5b65-954a-73ca55de365b',
    name: 'iam.tenant.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '36e514c2-96e0-5aef-91e1-0d54a394de1c',
    name: 'iam.tenant.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '96a8df09-d2c2-5fd7-88fe-0d0091425830',
    name: 'iam.tenant.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.tenant */

  /* #region iam.tag */
  {
    id: '7d4783dc-f608-5bbd-bd40-ebeb0c748680',
    name: 'iam.tag.access',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'bebccab8-9fe6-5267-8b7a-044905c850e7',
    name: 'iam.tag.get',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'e22418b4-e7a5-58da-a6ec-73a04d73f84c',
    name: 'iam.tag.create',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'd7f1c2c0-297c-561f-9abc-9c0302f3bcd8',
    name: 'iam.tag.update',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: 'beb612c1-e5a0-5893-9d1c-f0860222d552',
    name: 'iam.tag.upsert',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  {
    id: '8e1b67b9-1ab1-5b25-870e-8382316a5b4e',
    name: 'iam.tag.delete',
    boundedContextId: '43bf8c22-0049-5919-8a79-cc76f87691be',
    roleIds: [],
  },
  /* #endregion iam.tag */
];

/**
 * Seeded with value 'false' so the forced policy exists from boot for operators to discover. The
 * seeder never overwrites `value` (see `@api/iam/iam.seeder.ts`): what an operator sets survives
 * every boot.
 */
export const keyValues = [
  {
    // uuidv5('iam.twoFactor.required', '3eb6ecd7-2f06-4d41-934c-3f813c96982a').
    id: '5a4360e3-6061-5124-8c94-91c17409d91c',
    key: IAM_TWO_FACTOR_REQUIRED_KEY,
    type: ToolsKeyValueTypeEnum.BOOLEAN,
    value: 'false',
    isCached: true,
    isActive: true,
    description:
      'Forced two-factor policy. When true (and IAM_TWO_FACTOR_ENABLED is true), every USER account ' +
      'without two-factor authentication must enrol during its next sign-in, before it gets a session. ' +
      'Live sessions are not revoked.',
  },
];
