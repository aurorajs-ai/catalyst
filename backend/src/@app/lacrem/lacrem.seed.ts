/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem
 */
export const boundedContexts = [
  {
    id: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    name: 'Lacrem',
    root: 'lacrem',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: 'd84e0022-11ac-535b-adc7-e9bd77f2acae',
    name: 'lacrem.access',
    boundedContextId: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    roleIds: [],
  },

  /* #region lacrem.shipment */
  {
    id: '02b43307-06c8-5c05-8b07-1b83004bc4d6',
    name: 'lacrem.shipment.access',
    boundedContextId: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    roleIds: [],
  },
  {
    id: '271bd35b-2364-5ea1-9d15-322c2c244478',
    name: 'lacrem.shipment.get',
    boundedContextId: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    roleIds: [],
  },
  {
    id: '32d370b9-0e94-505f-a181-23bc75bcd12c',
    name: 'lacrem.shipment.create',
    boundedContextId: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    roleIds: [],
  },
  {
    id: '10d3f573-eb6b-5d4d-8a1b-e3729a657a80',
    name: 'lacrem.shipment.update',
    boundedContextId: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    roleIds: [],
  },
  {
    id: '916a206f-1736-5aae-b545-1dc730f97c0a',
    name: 'lacrem.shipment.upsert',
    boundedContextId: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    roleIds: [],
  },
  {
    id: 'aad2c565-e35d-53f2-8ca4-97958ff8f05e',
    name: 'lacrem.shipment.delete',
    boundedContextId: 'a39575e8-47ab-51a4-9d96-d847e5bef946',
    roleIds: [],
  },
  /* #endregion lacrem.shipment */
];
