import {
  ProductionPlanningProductionOrderPositionEventStatusEnum as EventStatus,
  ProductionPlanningProductionOrderPositionStatusEnum as PositionStatus,
} from '@src/src/app/aurora.types';
import {
  accountIdsPayloadPatch,
  assignableEquipmentOptions,
  buildPositionEquipments,
  decodeEquipmentSelectionKey,
  dialogOptionsFor,
  encodeEquipmentSelectionKey,
  formatPositionEquipmentsLabel,
  initialAccountIds,
  initialEquipmentSelectionKeys,
  isCloseableStatus,
  operatorAccountOptions,
  retainAssignableSelection,
  shouldLoadDialogOptions,
  summarizePositionEvents,
  type AssignableEquipment,
  type OperatorAccount,
  type PositionEquipments,
} from './production-order-position.derive';

const MOBILE_MIXER: AssignableEquipment = {
  id: 'equipment-mobile-1',
  name: 'Mobile Mixer',
  type: 'MOBILE',
  roomId: null,
  equipmentFormats: null,
  processes: [
    {
      id: 'process-1',
      name: 'Mixing',
      rowId: 1,
      isWeightRequired: true,
      isEquipmentRequired: false,
    },
  ],
};

const STATIONARY_SIEVE_ROOM_1: AssignableEquipment = {
  id: 'equipment-sieve-1',
  name: 'Sieve',
  type: 'STATIONARY',
  roomId: 'room-1',
  equipmentFormats: [
    { id: 'format-fine', name: 'Fine mesh' },
    { id: 'format-coarse', name: 'Coarse mesh' },
  ],
  processes: [
    {
      id: 'process-2',
      name: 'Sieving',
      rowId: 2,
      isWeightRequired: false,
      isEquipmentRequired: true,
    },
  ],
};

const STATIONARY_DRYER_ROOM_2: AssignableEquipment = {
  id: 'equipment-dryer-1',
  name: 'Dryer',
  type: 'STATIONARY',
  roomId: 'room-2',
  equipmentFormats: null,
  processes: [
    {
      id: 'process-3',
      name: 'Drying',
      rowId: 3,
      isWeightRequired: true,
      isEquipmentRequired: true,
    },
  ],
};

describe('encodeEquipmentSelectionKey / decodeEquipmentSelectionKey', () => {
  it('should round-trip a combination with a format', () => {
    const key = encodeEquipmentSelectionKey({
      equipmentId: 'equipment-sieve-1',
      equipmentFormatId: 'format-fine',
    });
    expect(decodeEquipmentSelectionKey(key)).toEqual({
      equipmentId: 'equipment-sieve-1',
      equipmentFormatId: 'format-fine',
    });
  });

  it('should round-trip a combination without a format', () => {
    const key = encodeEquipmentSelectionKey({
      equipmentId: 'equipment-mobile-1',
      equipmentFormatId: null,
    });
    expect(decodeEquipmentSelectionKey(key)).toEqual({
      equipmentId: 'equipment-mobile-1',
      equipmentFormatId: null,
    });
  });
});

describe('assignableEquipmentOptions', () => {
  it('should offer no options when no room is selected', () => {
    expect(
      assignableEquipmentOptions({
        equipments: [MOBILE_MIXER, STATIONARY_SIEVE_ROOM_1],
        selectedRoomIds: [],
      }),
    ).toEqual([]);
  });

  it('should offer STATIONARY equipment of the selected room expanded by format, plus MOBILE equipment', () => {
    const options = assignableEquipmentOptions({
      equipments: [MOBILE_MIXER, STATIONARY_SIEVE_ROOM_1],
      selectedRoomIds: ['room-1'],
    });
    expect(options).toEqual([
      { value: 'equipment-mobile-1:', label: 'Mobile Mixer' },
      { value: 'equipment-sieve-1:format-fine', label: 'Sieve (Fine mesh)' },
      { value: 'equipment-sieve-1:format-coarse', label: 'Sieve (Coarse mesh)' },
    ]);
  });

  it('should produce two distinguishable options for an equipment with two formats', () => {
    const options = assignableEquipmentOptions({
      equipments: [STATIONARY_SIEVE_ROOM_1],
      selectedRoomIds: ['room-1'],
    });
    expect(options).toEqual([
      { value: 'equipment-sieve-1:format-fine', label: 'Sieve (Fine mesh)' },
      { value: 'equipment-sieve-1:format-coarse', label: 'Sieve (Coarse mesh)' },
    ]);
  });

  it('should produce a single option without a suffix for an equipment without formats', () => {
    const options = assignableEquipmentOptions({
      equipments: [STATIONARY_DRYER_ROOM_2],
      selectedRoomIds: ['room-2'],
    });
    expect(options).toEqual([{ value: 'equipment-dryer-1:', label: 'Dryer' }]);
  });

  it('should grow the offer as more rooms are added, without duplicating MOBILE equipment', () => {
    const withOneRoom = assignableEquipmentOptions({
      equipments: [MOBILE_MIXER, STATIONARY_SIEVE_ROOM_1, STATIONARY_DRYER_ROOM_2],
      selectedRoomIds: ['room-1'],
    });
    const withTwoRooms = assignableEquipmentOptions({
      equipments: [MOBILE_MIXER, STATIONARY_SIEVE_ROOM_1, STATIONARY_DRYER_ROOM_2],
      selectedRoomIds: ['room-1', 'room-2'],
    });
    expect(withOneRoom.map((o) => o.value)).toEqual([
      'equipment-mobile-1:',
      'equipment-sieve-1:format-fine',
      'equipment-sieve-1:format-coarse',
    ]);
    expect(withTwoRooms.map((o) => o.value)).toEqual([
      'equipment-mobile-1:',
      'equipment-sieve-1:format-fine',
      'equipment-sieve-1:format-coarse',
      'equipment-dryer-1:',
    ]);
  });

  it('should never offer a STATIONARY equipment whose room is not selected (covers equipment scoped to another center too, since it is excluded the same way)', () => {
    const options = assignableEquipmentOptions({
      equipments: [STATIONARY_DRYER_ROOM_2],
      selectedRoomIds: ['room-1'],
    });
    expect(options).toEqual([]);
  });
});

describe('retainAssignableSelection', () => {
  it('should drop all combinations of a STATIONARY equipment whose room was removed, keeping the other room combinations', () => {
    const assignableAfterRemovingRoom1 = assignableEquipmentOptions({
      equipments: [STATIONARY_SIEVE_ROOM_1, STATIONARY_DRYER_ROOM_2],
      selectedRoomIds: ['room-2'],
    }).map((o) => o.value);

    const kept = retainAssignableSelection({
      selectedKeys: ['equipment-sieve-1:format-fine', 'equipment-dryer-1:'],
      assignableKeys: assignableAfterRemovingRoom1,
    });

    expect(kept).toEqual(['equipment-dryer-1:']);
  });

  it('should keep MOBILE equipment combinations when a room is removed but another remains selected', () => {
    const assignableAfterRemovingRoom1 = assignableEquipmentOptions({
      equipments: [MOBILE_MIXER, STATIONARY_SIEVE_ROOM_1, STATIONARY_DRYER_ROOM_2],
      selectedRoomIds: ['room-2'],
    }).map((o) => o.value);

    const kept = retainAssignableSelection({
      selectedKeys: ['equipment-mobile-1:', 'equipment-sieve-1:format-fine'],
      assignableKeys: assignableAfterRemovingRoom1,
    });

    expect(kept).toEqual(['equipment-mobile-1:']);
  });

  it('should empty the selection, MOBILE included, when the last room is removed', () => {
    const assignableWithNoRooms = assignableEquipmentOptions({
      equipments: [MOBILE_MIXER, STATIONARY_SIEVE_ROOM_1],
      selectedRoomIds: [],
    }).map((o) => o.value);

    const kept = retainAssignableSelection({
      selectedKeys: ['equipment-mobile-1:', 'equipment-sieve-1:format-fine'],
      assignableKeys: assignableWithNoRooms,
    });

    expect(kept).toEqual([]);
  });
});

describe('buildPositionEquipments', () => {
  it('should build a complete entry for a selected combination with a format', () => {
    const result = buildPositionEquipments({
      selectedKeys: ['equipment-sieve-1:format-fine'],
      equipments: [STATIONARY_SIEVE_ROOM_1],
      previous: null,
    });

    expect(result).toEqual([
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [
          {
            id: 'process-2',
            name: 'Sieving',
            rowId: 2,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
    ]);
  });

  it('should produce two entries with the same equipmentId and different equipmentFormatId for the same equipment with two formats', () => {
    const result = buildPositionEquipments({
      selectedKeys: ['equipment-sieve-1:format-fine', 'equipment-sieve-1:format-coarse'],
      equipments: [STATIONARY_SIEVE_ROOM_1],
      previous: null,
    });

    expect(result).toEqual([
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [
          {
            id: 'process-2',
            name: 'Sieving',
            rowId: 2,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-coarse',
        equipmentFormatName: 'Coarse mesh',
        equipmentProcesses: [
          {
            id: 'process-2',
            name: 'Sieving',
            rowId: 2,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
    ]);
  });

  it('should populate equipmentFormatId/equipmentFormatName as null for an equipment without formats', () => {
    const result = buildPositionEquipments({
      selectedKeys: ['equipment-dryer-1:'],
      equipments: [STATIONARY_DRYER_ROOM_2],
      previous: null,
    });

    expect(result).toEqual([
      {
        equipmentId: 'equipment-dryer-1',
        equipmentName: 'Dryer',
        equipmentFormatId: null,
        equipmentFormatName: null,
        equipmentProcesses: [
          {
            id: 'process-3',
            name: 'Drying',
            rowId: 3,
            isWeightRequired: true,
            isEquipmentRequired: true,
          },
        ],
      },
    ]);
  });

  it('should preserve the values of the previous entry for a combination that remains selected, even if the equipment processes changed since', () => {
    const previous: PositionEquipments = [
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve (old name)',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh (old)',
        equipmentProcesses: [
          {
            id: 'process-old',
            name: 'Old process',
            rowId: 99,
            isWeightRequired: false,
            isEquipmentRequired: false,
          },
        ],
      },
    ];

    const result = buildPositionEquipments({
      selectedKeys: ['equipment-sieve-1:format-fine'],
      // the equipment's live processes changed — the preserved entry must NOT reflect this
      equipments: [STATIONARY_SIEVE_ROOM_1],
      previous,
    });

    expect(result).toEqual(previous);
  });

  it('should compose a fresh entry for a combination added on top of a preserved one', () => {
    const previous: PositionEquipments = [
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [
          {
            id: 'process-2',
            name: 'Sieving',
            rowId: 2,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
    ];

    const result = buildPositionEquipments({
      selectedKeys: ['equipment-sieve-1:format-fine', 'equipment-dryer-1:'],
      equipments: [STATIONARY_SIEVE_ROOM_1, STATIONARY_DRYER_ROOM_2],
      previous,
    });

    expect(result).toEqual([
      previous[0],
      {
        equipmentId: 'equipment-dryer-1',
        equipmentName: 'Dryer',
        equipmentFormatId: null,
        equipmentFormatName: null,
        equipmentProcesses: [
          {
            id: 'process-3',
            name: 'Drying',
            rowId: 3,
            isWeightRequired: true,
            isEquipmentRequired: true,
          },
        ],
      },
    ]);
  });

  it('should normalize the shape of every entry, including preserved ones, discarding foreign keys such as __typename (D11)', () => {
    const previousWithApolloNoise = [
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [
          {
            __typename: 'ProductionPlanningProcess',
            id: 'process-2',
            name: 'Sieving',
            rowId: 2,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
    ] as unknown as PositionEquipments;

    const result = buildPositionEquipments({
      selectedKeys: ['equipment-sieve-1:format-fine'],
      equipments: [STATIONARY_SIEVE_ROOM_1],
      previous: previousWithApolloNoise,
    });

    expect(result).toEqual([
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [
          {
            id: 'process-2',
            name: 'Sieving',
            rowId: 2,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
    ]);
    // the projected entry carries none of the source object's foreign keys
    expect(result[0]).not.toHaveProperty('__typename');
    expect(result[0].equipmentProcesses[0]).not.toHaveProperty('__typename');
  });

  it('should produce an empty snapshot when nothing is selected', () => {
    expect(
      buildPositionEquipments({
        selectedKeys: [],
        equipments: [STATIONARY_SIEVE_ROOM_1],
        previous: null,
      }),
    ).toEqual([]);
  });
});

describe('initialEquipmentSelectionKeys', () => {
  it('should map each snapshot entry to its composite key', () => {
    const equipments: PositionEquipments = [
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [],
      },
      {
        equipmentId: 'equipment-dryer-1',
        equipmentName: 'Dryer',
        equipmentFormatId: null,
        equipmentFormatName: null,
        equipmentProcesses: [],
      },
    ];

    expect(initialEquipmentSelectionKeys(equipments)).toEqual([
      'equipment-sieve-1:format-fine',
      'equipment-dryer-1:',
    ]);
  });

  it('should hydrate two keys for two entries of the same equipment with different formats', () => {
    const equipments: PositionEquipments = [
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [],
      },
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-coarse',
        equipmentFormatName: 'Coarse mesh',
        equipmentProcesses: [],
      },
    ];

    expect(initialEquipmentSelectionKeys(equipments)).toEqual([
      'equipment-sieve-1:format-fine',
      'equipment-sieve-1:format-coarse',
    ]);
  });

  it('should return an empty list for null/undefined snapshots', () => {
    expect(initialEquipmentSelectionKeys(null)).toEqual([]);
    expect(initialEquipmentSelectionKeys(undefined)).toEqual([]);
  });
});

describe('shouldLoadDialogOptions', () => {
  it('should not fetch when the center is unknown', () => {
    expect(shouldLoadDialogOptions({ centerId: null, lastLoadedCenterId: null })).toBe(false);
    expect(shouldLoadDialogOptions({ centerId: null, lastLoadedCenterId: 'center-1' })).toBe(false);
  });

  it('should fetch on the first dialog opening for a known center', () => {
    expect(shouldLoadDialogOptions({ centerId: 'center-1', lastLoadedCenterId: null })).toBe(true);
  });

  it('should not refetch when the center did not change since the last successful load', () => {
    expect(shouldLoadDialogOptions({ centerId: 'center-1', lastLoadedCenterId: 'center-1' })).toBe(
      false,
    );
  });

  it('should fetch again when the center changed since the last successful load', () => {
    expect(shouldLoadDialogOptions({ centerId: 'center-2', lastLoadedCenterId: 'center-1' })).toBe(
      true,
    );
  });
});

describe('dialogOptionsFor', () => {
  it('should offer the previously fetched items when the center is known', () => {
    expect(dialogOptionsFor({ centerId: 'center-1', items: ['room-1', 'room-2'] })).toEqual([
      'room-1',
      'room-2',
    ]);
  });

  it('should never offer a stale catalog when the center is unknown, even if items were fetched for a previous center', () => {
    expect(dialogOptionsFor({ centerId: null, items: ['room-1', 'room-2'] })).toEqual([]);
  });
});

describe('formatPositionEquipmentsLabel', () => {
  it('should format a single entry with a format as "equipmentName (equipmentFormatName)"', () => {
    const equipments: PositionEquipments = [
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [],
      },
    ];
    expect(formatPositionEquipmentsLabel(equipments)).toBe('Sieve (Fine mesh)');
  });

  it('should format an entry without a format with no suffix', () => {
    const equipments: PositionEquipments = [
      {
        equipmentId: 'equipment-dryer-1',
        equipmentName: 'Dryer',
        equipmentFormatId: null,
        equipmentFormatName: null,
        equipmentProcesses: [],
      },
    ];
    expect(formatPositionEquipmentsLabel(equipments)).toBe('Dryer');
  });

  it('should join multiple entries with a comma, mixing formatted and unformatted equipment', () => {
    const equipments: PositionEquipments = [
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-fine',
        equipmentFormatName: 'Fine mesh',
        equipmentProcesses: [],
      },
      {
        equipmentId: 'equipment-sieve-1',
        equipmentName: 'Sieve',
        equipmentFormatId: 'format-coarse',
        equipmentFormatName: 'Coarse mesh',
        equipmentProcesses: [],
      },
      {
        equipmentId: 'equipment-dryer-1',
        equipmentName: 'Dryer',
        equipmentFormatId: null,
        equipmentFormatName: null,
        equipmentProcesses: [],
      },
    ];
    expect(formatPositionEquipmentsLabel(equipments)).toBe(
      'Sieve (Fine mesh), Sieve (Coarse mesh), Dryer',
    );
  });

  it('should return an empty string for null, undefined, or an empty snapshot', () => {
    expect(formatPositionEquipmentsLabel(null)).toBe('');
    expect(formatPositionEquipmentsLabel(undefined)).toBe('');
    expect(formatPositionEquipmentsLabel([])).toBe('');
  });
});

describe('operatorAccountOptions', () => {
  it('should compose the label as "name surname (username)"', () => {
    const accounts: (OperatorAccount | null)[] = [
      {
        id: 'account-1',
        username: 'jdoe',
        email: 'jdoe@example.com',
        name: 'Jane',
        surname: 'Doe',
      },
    ];
    expect(operatorAccountOptions(accounts)).toEqual([
      { value: 'account-1', label: 'Jane Doe (jdoe)' },
    ]);
  });

  it('should produce a non-empty label with just the username for an account without name nor surname', () => {
    const accounts: (OperatorAccount | null)[] = [
      { id: 'account-1', username: 'jdoe', email: null, name: null, surname: null },
    ];
    expect(operatorAccountOptions(accounts)).toEqual([{ value: 'account-1', label: '(jdoe)' }]);
  });

  it('should not leave double or trailing spaces for an account with only name or only surname', () => {
    const onlyName: (OperatorAccount | null)[] = [
      { id: 'account-1', username: 'jdoe', email: null, name: 'Jane', surname: null },
    ];
    const onlySurname: (OperatorAccount | null)[] = [
      { id: 'account-2', username: 'dsmith', email: null, name: null, surname: 'Smith' },
    ];
    expect(operatorAccountOptions(onlyName)).toEqual([
      { value: 'account-1', label: 'Jane (jdoe)' },
    ]);
    expect(operatorAccountOptions(onlySurname)).toEqual([
      { value: 'account-2', label: 'Smith (dsmith)' },
    ]);
  });

  it('should produce distinct labels for two homonymous accounts with different usernames', () => {
    const accounts: (OperatorAccount | null)[] = [
      { id: 'account-1', username: 'jdoe1', email: null, name: 'Jane', surname: 'Doe' },
      { id: 'account-2', username: 'jdoe2', email: null, name: 'Jane', surname: 'Doe' },
    ];
    expect(operatorAccountOptions(accounts)).toEqual([
      { value: 'account-1', label: 'Jane Doe (jdoe1)' },
      { value: 'account-2', label: 'Jane Doe (jdoe2)' },
    ]);
  });

  it('should discard null elements of the input array', () => {
    const accounts: (OperatorAccount | null)[] = [
      null,
      { id: 'account-1', username: 'jdoe', email: null, name: 'Jane', surname: 'Doe' },
      null,
    ];
    expect(operatorAccountOptions(accounts)).toEqual([
      { value: 'account-1', label: 'Jane Doe (jdoe)' },
    ]);
  });
});

describe('isCloseableStatus', () => {
  it('should offer the close action for an ON_HOLD position', () => {
    expect(isCloseableStatus(PositionStatus.ON_HOLD)).toBe(true);
  });

  it('should not offer the close action for PENDING, IN_PROGRESS, or DONE', () => {
    expect(isCloseableStatus(PositionStatus.PENDING)).toBe(false);
    expect(isCloseableStatus(PositionStatus.IN_PROGRESS)).toBe(false);
    expect(isCloseableStatus(PositionStatus.DONE)).toBe(false);
  });

  it('should not offer the close action for a null or undefined status', () => {
    expect(isCloseableStatus(null)).toBe(false);
    expect(isCloseableStatus(undefined)).toBe(false);
  });
});

describe('initialAccountIds', () => {
  it('should extract the id of each account of initial.accounts', () => {
    const accounts = [{ id: 'account-1' }, { id: 'account-2' }];
    expect(initialAccountIds(accounts)).toEqual(['account-1', 'account-2']);
  });

  it('should return an empty list for null, undefined, or an empty array', () => {
    expect(initialAccountIds(null)).toEqual([]);
    expect(initialAccountIds(undefined)).toEqual([]);
    expect(initialAccountIds([])).toEqual([]);
  });

  it('should discard null elements of the accounts array', () => {
    const accounts = [null, { id: 'account-1' }, null];
    expect(initialAccountIds(accounts)).toEqual(['account-1']);
  });
});

describe('accountIdsPayloadPatch', () => {
  // catalogAvailable × mode × selection — the 8 quadrants of the twin submits' guard.
  it('catalog available, edit mode, with selection -> includes accountIds', () => {
    expect(
      accountIdsPayloadPatch({ catalogAvailable: true, mode: 'edit', accountIds: ['account-1'] }),
    ).toEqual({ accountIds: ['account-1'] });
  });

  it('catalog available, edit mode, no selection -> includes accountIds empty (explicit "deselect all")', () => {
    expect(
      accountIdsPayloadPatch({ catalogAvailable: true, mode: 'edit', accountIds: [] }),
    ).toEqual({ accountIds: [] });
  });

  it('catalog available, new mode, with selection -> includes accountIds', () => {
    expect(
      accountIdsPayloadPatch({ catalogAvailable: true, mode: 'new', accountIds: ['account-1'] }),
    ).toEqual({ accountIds: ['account-1'] });
  });

  it('catalog available, new mode, no selection -> omits accountIds (nothing to touch on create)', () => {
    expect(accountIdsPayloadPatch({ catalogAvailable: true, mode: 'new', accountIds: [] })).toEqual(
      {},
    );
  });

  it('catalog unavailable, edit mode, with selection -> omits accountIds (pivot left untouched)', () => {
    expect(
      accountIdsPayloadPatch({ catalogAvailable: false, mode: 'edit', accountIds: ['account-1'] }),
    ).toEqual({});
  });

  it('catalog unavailable, edit mode, no selection -> omits accountIds', () => {
    expect(
      accountIdsPayloadPatch({ catalogAvailable: false, mode: 'edit', accountIds: [] }),
    ).toEqual({});
  });

  it('catalog unavailable, new mode, with selection -> omits accountIds', () => {
    expect(
      accountIdsPayloadPatch({ catalogAvailable: false, mode: 'new', accountIds: ['account-1'] }),
    ).toEqual({});
  });

  it('catalog unavailable, new mode, no selection -> omits accountIds', () => {
    expect(
      accountIdsPayloadPatch({ catalogAvailable: false, mode: 'new', accountIds: [] }),
    ).toEqual({});
  });
});

describe('summarizePositionEvents', () => {
  it('reports zero events and no running event for a missing or empty relation', () => {
    expect(summarizePositionEvents(undefined)).toEqual({ count: 0, hasRunning: false });
    expect(summarizePositionEvents(null)).toEqual({ count: 0, hasRunning: false });
    expect(summarizePositionEvents([])).toEqual({ count: 0, hasRunning: false });
  });

  it('counts every event and reports no running event when all are DONE', () => {
    const events = [{ status: EventStatus.DONE }, { status: EventStatus.DONE }];

    expect(summarizePositionEvents(events)).toEqual({ count: 2, hasRunning: false });
  });

  it('flags hasRunning as soon as one event is IN_PROGRESS', () => {
    const events = [
      { status: EventStatus.DONE },
      { status: EventStatus.IN_PROGRESS },
      { status: EventStatus.DONE },
    ];

    expect(summarizePositionEvents(events)).toEqual({ count: 3, hasRunning: true });
  });

  it('ignores null entries of the relation array when counting', () => {
    expect(summarizePositionEvents([null, { status: EventStatus.DONE }])).toEqual({
      count: 1,
      hasRunning: false,
    });
  });
});
