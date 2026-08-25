import { expect } from 'chai';

import type { AuroraProperty } from '../../../src/sheets/domain/types.js';

import { mapPropertyToRow } from '../../../src/sheets/sync/yaml-to-sheet.js';

const headers = ['name', 'type', 'rel.aggregateName', 'rel.modulePath'];

function relationProperty(modulePath: string): AuroraProperty {
  return {
    name: 'userId',
    relationship: {
      aggregateName: 'IamUser',
      modulePath,
      type: 'many-to-one',
    },
    type: 'relationship',
  };
}

function linkContext(overrides = {}) {
  return {
    allBcConfigs: { iam: { spreadsheetId: 'iam-sheet' } },
    currentBcName: 'common',
    externalSheetIdsCache: new Map<string, Map<string, number>>(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sheetsApi: {} as any,
    ...overrides,
  };
}

describe('the relation hyperlink', () => {
  // The sheets are named after the MODULE (`user`), while the column shows the
  // AGGREGATE (`IamUser`). Looking the sheet up by the displayed text would miss
  // every time — the link has to come from `rel.modulePath`.
  it('links to the module sheet and shows the aggregate name', async () => {
    const row = await mapPropertyToRow(
      relationProperty('common/user'),
      headers,
      new Map([['user', 42]]),
      linkContext(),
    );
    expect(row[2]).to.equal('=HYPERLINK("#gid=42", "IamUser")');
  });

  it('links across bounded contexts with a full URL', async () => {
    const externalIds = new Map<string, Map<string, number>>([
      ['iam', new Map([['user', 7]])],
    ]);
    const row = await mapPropertyToRow(
      relationProperty('iam/user'),
      headers,
      new Map(),
      linkContext({ externalSheetIdsCache: externalIds }),
    );
    expect(row[2]).to.equal(
      '=HYPERLINK("https://docs.google.com/spreadsheets/d/iam-sheet/edit#gid=7", "IamUser")',
    );
  });

  it('writes plain text when the module has no sheet', async () => {
    const row = await mapPropertyToRow(
      relationProperty('sales/order'),
      headers,
      new Map(),
      linkContext(),
    );
    expect(row[2]).to.equal('IamUser');
  });

  it('writes plain text for a property with no relation', async () => {
    const row = await mapPropertyToRow(
      { name: 'code', type: 'varchar' },
      headers,
      new Map([['user', 42]]),
      linkContext(),
    );
    expect(row[2]).to.equal('');
  });
});
