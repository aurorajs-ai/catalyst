import { expect } from 'chai';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  appendHeaderColumns,
  applyColumnWidths,
  deleteRetiredColumns,
  pushBoundedContext,
  renameHeaderColumns,
  reorderColumns,
} from '../../../src/sheets/sync/yaml-to-sheet.js';

interface Call {
  args: unknown;
  name: string;
}

function makeApi(sheet: unknown, calls: Call[]) {
  return {
    spreadsheets: {
      batchUpdate(args: unknown) {
        calls.push({ args, name: 'batchUpdate' });
        return Promise.resolve({});
      },
      get(args: unknown) {
        calls.push({ args, name: 'get' });
        return Promise.resolve({ data: { sheets: sheet === null ? [] : [sheet] } });
      },
      values: {
        update(args: unknown) {
          calls.push({ args, name: 'update' });
          return Promise.resolve({});
        },
      },
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any;
}

const existingHeaders = ['name', 'type'];
const headers = ['name', 'type', 'readonly', 'unsigned'];

function movesOf(calls: Call[]) {
  return calls
    .filter((c) => c.name === 'batchUpdate')
    .flatMap(
      (c) =>
        (
          c.args as {
            requestBody: {
              requests: {
                moveDimension: {
                  destinationIndex: number;
                  source: { endIndex: number; startIndex: number };
                };
              }[];
            };
          }
        ).requestBody.requests,
    )
    .map((r) => ({
      destination: r.moveDimension.destinationIndex,
      start: r.moveDimension.source.startIndex,
    }));
}

describe('yaml-to-sheet', () => {
  describe('appendHeaderColumns', () => {
    it('grows the grid by the shortfall, not by the whole header count', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 2 }, sheetId: 7, title: 'user' } },
        calls,
      );

      await appendHeaderColumns(api, 'sheet-id', 'user', { existingHeaders, headers });

      const batch = calls.find((c) => c.name === 'batchUpdate');
      expect(batch, 'the grid must grow').to.not.equal(undefined);
      const request = (batch!.args as {
        requestBody: { requests: { appendDimension: { length: number } }[] };
      }).requestBody.requests[0];
      expect(request.appendDimension.length).to.equal(2);
    });

    it('does not touch the grid when it is already wide enough', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 26 }, sheetId: 7, title: 'user' } },
        calls,
      );

      await appendHeaderColumns(api, 'sheet-id', 'user', { existingHeaders, headers });

      expect(calls.some((c) => c.name === 'batchUpdate')).to.equal(false);
    });

    it('writes only the new cells, starting at the first new column', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 26 }, sheetId: 7, title: 'user' } },
        calls,
      );

      await appendHeaderColumns(api, 'sheet-id', 'user', { existingHeaders, headers });

      const update = calls.find((c) => c.name === 'update');
      const args = update!.args as {
        range: string;
        requestBody: { values: string[][] };
      };
      expect(args.range).to.equal("'user'!C1");
      expect(args.requestBody.values).to.deep.equal([['readonly', 'unsigned']]);
    });

    // An unreadable grid must stop the push, never be read as "zero columns":
    // a 0 would ask for `headers.length` EXTRA columns on every run, growing the
    // sheet without bound until it hits the Sheets column limit.
    it('fails loudly when the column count is unknown', async () => {
      const calls: Call[] = [];
      const api = makeApi({ properties: { sheetId: 7, title: 'user' } }, calls);

      try {
        await appendHeaderColumns(api, 'sheet-id', 'user', { existingHeaders, headers });
        expect.fail('it must throw');
      } catch (error) {
        expect((error as Error).message).to.contain('user');
        expect(calls.some((c) => c.name === 'batchUpdate')).to.equal(false);
        expect(calls.some((c) => c.name === 'update')).to.equal(false);
      }
    });

    it('fails loudly when the sheet is not in the spreadsheet', async () => {
      const calls: Call[] = [];
      const api = makeApi(null, calls);

      try {
        await appendHeaderColumns(api, 'sheet-id', 'user', { existingHeaders, headers });
        expect.fail('it must throw');
      } catch (error) {
        expect((error as Error).message).to.contain('user');
      }
    });
  });

  describe('deleteRetiredColumns', () => {
    it('deletes each retired column, highest index first', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 6 }, sheetId: 7, title: 'user' } },
        calls,
      );

      const kept = await deleteRetiredColumns(api, 'sheet-id', 'user', [
        'name', 'type', 'primaryKey', 'nullable', 'decimals', 'values',
      ]);

      expect(kept).to.deep.equal(['name', 'type', 'nullable', 'values']);

      const batch = calls.find((c) => c.name === 'batchUpdate');
      const {requests} = (batch!.args as {
        requestBody: {
          requests: { deleteDimension: { range: { startIndex: number } } }[];
        };
      }).requestBody;
      // 4 before 2: deleting 2 first would shift 4 onto another column.
      expect(requests.map((r) => r.deleteDimension.range.startIndex)).to.deep.equal([4, 2]);
    });

    it('touches nothing when the sheet is already pruned', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 3 }, sheetId: 7, title: 'user' } },
        calls,
      );

      const kept = await deleteRetiredColumns(api, 'sheet-id', 'user', [
        'name', 'type', 'values',
      ]);

      expect(kept).to.deep.equal(['name', 'type', 'values']);
      expect(calls).to.have.length(0);
    });

    it('fails loudly when the sheet id cannot be resolved', async () => {
      const calls: Call[] = [];
      const api = makeApi(null, calls);

      try {
        await deleteRetiredColumns(api, 'sheet-id', 'user', ['name', 'primaryKey']);
        expect.fail('it must throw');
      } catch (error) {
        expect((error as Error).message).to.contain('sheet id');
        expect(calls.some((c) => c.name === 'batchUpdate')).to.equal(false);
      }
    });
  });

  describe('renameHeaderColumns', () => {
    it('rewrites just the header cell, keeping the column in place', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 4 }, sheetId: 7, title: 'user' } },
        calls,
      );

      const renamed = await renameHeaderColumns(api, 'sheet-id', 'user', [
        'name', 'type', 'maxLength/length', 'values',
      ]);

      expect(renamed).to.deep.equal(['name', 'type', 'length', 'values']);
      const update = calls.find((c) => c.name === 'update');
      const args = update!.args as { range: string; requestBody: { values: string[][] } };
      expect(args.range).to.equal("'user'!C1");
      expect(args.requestBody.values).to.deep.equal([['length']]);
      expect(calls.some((c) => c.name === 'batchUpdate')).to.equal(false);
    });

    // The renamed column claims the name: two columns called `rel.type` would
    // make every header lookup pick whichever came first.
    it('deletes the column already holding the target name', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 4 }, sheetId: 7, title: 'user' } },
        calls,
      );

      const renamed = await renameHeaderColumns(api, 'sheet-id', 'user', [
        'name', 'rel.type', 'relationship', 'description',
      ]);

      expect(renamed).to.deep.equal(['name', 'rel.type', 'description']);
      const batch = calls.find((c) => c.name === 'batchUpdate');
      const request = (batch!.args as {
        requestBody: {
          requests: { deleteDimension: { range: { startIndex: number } } }[];
        };
      }).requestBody.requests[0];
      expect(request.deleteDimension.range.startIndex).to.equal(1);
      // Renamed AFTER the delete, so at its shifted index.
      const update = calls.find((c) => c.name === 'update');
      expect((update!.args as { range: string }).range).to.equal("'user'!B1");
    });

    it('touches nothing when the sheet is already renamed', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 3 }, sheetId: 7, title: 'user' } },
        calls,
      );

      const renamed = await renameHeaderColumns(api, 'sheet-id', 'user', [
        'name', 'type', 'length',
      ]);

      expect(renamed).to.deep.equal(['name', 'type', 'length']);
      expect(calls).to.have.length(0);
    });
  });

  describe('reorderColumns', () => {
    it('leaves the sheet in the desired order', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 3 }, sheetId: 7, title: 'user' } },
        calls,
      );

      const final = await reorderColumns(api, 'sheet-id', 'user', ['description', 'name', 'type'], [
        'name',
        'type',
        'description',
      ]);

      expect(final).to.deep.equal(['name', 'type', 'description']);
      expect(movesOf(calls)).to.have.length.greaterThan(0);
    });

    // `destinationIndex` is read in the coordinate space BEFORE the column is
    // removed, so a move to the RIGHT would need `to + 1`. The planner never
    // needs one: it always pulls the wanted column LEFT into place, because every
    // index before the target already holds a placed column. This pins that
    // invariant — if a plan ever moves right, the off-by-one starts to matter.
    it('only ever moves a column left, so the destination is the target index', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 4 }, sheetId: 7, title: 'user' } },
        calls,
      );

      const final = await reorderColumns(
        api,
        'sheet-id',
        'user',
        ['description', 'nullable', 'type', 'name'],
        ['name', 'type', 'nullable', 'description'],
      );

      expect(final).to.deep.equal(['name', 'type', 'nullable', 'description']);
      for (const move of movesOf(calls)) {
        expect(move.start, 'a move to the right needs the +1 offset').to.be.greaterThan(
          move.destination - 1,
        );
      }
    });

    it('touches nothing when the sheet is already in order', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 2 }, sheetId: 7, title: 'user' } },
        calls,
      );

      await reorderColumns(api, 'sheet-id', 'user', ['name', 'type'], ['name', 'type']);
      expect(calls).to.have.length(0);
    });
  });

  describe('applyColumnWidths', () => {
    it('sets a width per column, from the table', async () => {
      const calls: Call[] = [];
      const api = makeApi(
        { properties: { gridProperties: { columnCount: 3 }, sheetId: 7, title: 'user' } },
        calls,
      );

      await applyColumnWidths(api, 'sheet-id', 'user', ['name', 'readonly', 'description']);

      const {requests} = (calls.find((c) => c.name === 'batchUpdate')!.args as {
        requestBody: {
          requests: {
            updateDimensionProperties: {
              properties: { pixelSize: number };
              range: { startIndex: number };
            };
          }[];
        };
      }).requestBody;

      expect(requests).to.have.length(3);
      expect(requests.map((r) => r.updateDimensionProperties.range.startIndex)).to.deep.equal([0, 1, 2]);
      const widths = requests.map((r) => r.updateDimensionProperties.properties.pixelSize);
      expect(widths[2]).to.be.greaterThan(widths[0]);
      expect(widths[1]).to.be.lessThan(widths[0]);
    });
  });

  describe('pushBoundedContext — module file name', () => {
    let blueprintPath: string;

    beforeEach(() => {
      blueprintPath = mkdtempSync(join(tmpdir(), 'aurora-sheets-push-'));
      mkdirSync(join(blueprintPath, 'iam'), { recursive: true });
    });

    afterEach(() => {
      rmSync(blueprintPath, { force: true, recursive: true });
    });

    it('reads only *.module.yaml files and ignores an old-named one', async () => {
      // Both files are invalid on purpose: a file that is read fails validation and is named in
      // `modulesFailed`, so the list shows exactly which files the push opened.
      writeFileSync(join(blueprintPath, 'iam', 'account.module.yaml'), 'moduleName: account\n');
      writeFileSync(join(blueprintPath, 'iam', 'role.aurora.yaml'), 'moduleName: role\n');

      const result = await pushBoundedContext(
        {
          allBcConfigs: {},
          boundedContextName: 'iam',
          blueprintPath,
          sheetsApi: {} as never,
          spreadsheetId: 'sheet-id',
        },
        { dryRun: true },
      );

      expect(result.modulesFailed).to.deep.equal(['account']);
    });
  });
});
