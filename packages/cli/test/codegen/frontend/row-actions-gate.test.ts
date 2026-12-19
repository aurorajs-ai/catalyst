/**
 * Frontend emission planner — a list with no row action has no actions column.
 *
 * `deleteById` and `updateById` (the latter also needs `findById`) are the only
 * operations the row actions menu offers. With both unavailable in the `ui`
 * layer the menu would open empty, so the list drops the column and its
 * import, the planner skips the cell component and the barrel stops exporting
 * it. The three consumers share `hasRowActions`.
 *
 * The `select` column is outside this gate and must stay in every list.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';
import type { EmittedFiles } from '../../helpers/module-emission.ts';

import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.ts';
import { emitModule } from '../../helpers/module-emission.ts';

type Mode = 'dialog-mode' | 'view-mode';
type Excluded = Parameters<typeof excludedCreateFixtures>[0];

const MODS: Record<Mode, string> = { 'dialog-mode': 'baseline-dialog', 'view-mode': 'baseline-view' };
const featuresDir = (mode: Mode): string => `src/app/domains/admin/apps/iam/${MODS[mode]}/features`;
const listFile = (mode: Mode): string => `${featuresDir(mode)}/${MODS[mode]}-list.component.ts`;
const cellFile = (mode: Mode): string => `${featuresDir(mode)}/${MODS[mode]}-list-actions-cell.component.ts`;
const barrelFile = (mode: Mode): string => `${featuresDir(mode)}/index.ts`;

const emit = (mode: Mode, excluded: Excluded, patch: Partial<ModuleDefinitionSchema> = {}): Promise<EmittedFiles> =>
  emitModule({ ...excludedCreateFixtures(excluded)[mode], ...patch });

describe('frontend emission planner — row actions column follows updateById / deleteById (ui)', () => {
  for (const mode of ['view-mode', 'dialog-mode'] as const) {
    describe(mode, () => {
      it('updateById and deleteById excluded: no actions column, no cell import, no cell file, no barrel export', async () => {
        const files = await emit(mode, ['updateById', 'deleteById']);
        const list = files[listFile(mode)];

        expect(list).to.be.a('string');
        expect(list).to.not.include("id: 'actions'");
        expect(list).to.not.include('ListActionsCell');
        expect(files).to.not.have.property(cellFile(mode));
        expect(files[barrelFile(mode)]).to.not.include('list-actions-cell');
      });

      it('updateById and deleteById excluded: the select column stays', async () => {
        const files = await emit(mode, ['updateById', 'deleteById']);

        expect(files[listFile(mode)]).to.include("id: 'select'");
      });

      it('updateById and findById excluded, deleteById available: the column stays', async () => {
        const files = await emit(mode, ['updateById', 'findById']);

        expect(files[listFile(mode)]).to.include("id: 'actions'");
        expect(files).to.have.property(cellFile(mode));
        expect(files[barrelFile(mode)]).to.include('list-actions-cell');
      });

      it('deleteById and findById excluded, updateById declared: no actions column, no cell import, no cell file, no barrel export', async () => {
        const files = await emit(mode, ['deleteById', 'findById']);
        const list = files[listFile(mode)];

        expect(list).to.be.a('string');
        expect(list).to.not.include("id: 'actions'");
        expect(list).to.not.include('ListActionsCell');
        expect(files).to.not.have.property(cellFile(mode));
        expect(files[barrelFile(mode)]).to.not.include('list-actions-cell');
      });

      it('only deleteById excluded: the column stays for the edit action', async () => {
        const files = await emit(mode, ['deleteById']);

        expect(files[listFile(mode)]).to.include("id: 'actions'");
        expect(files).to.have.property(cellFile(mode));
      });

      it('only updateById excluded: the column stays for the delete action', async () => {
        const files = await emit(mode, ['updateById']);

        expect(files[listFile(mode)]).to.include("id: 'actions'");
        expect(files).to.have.property(cellFile(mode));
      });

      it('both excluded from [rest] only: the ui layer still has actions, the column stays', async () => {
        const files = await emit(mode, [
          { layers: ['rest'], operation: 'updateById' },
          { layers: ['rest'], operation: 'deleteById' },
        ]);

        expect(files[listFile(mode)]).to.include("id: 'actions'");
        expect(files).to.have.property(cellFile(mode));
      });

      it('custom-fields list with no row action: no actions column either', async () => {
        const files = await emit(mode, ['updateById', 'deleteById'], { hasCustomFields: true });
        const list = files[listFile(mode)];

        expect(list).to.include('customFieldColumns');
        expect(list).to.not.include("id: 'actions'");
        expect(list).to.not.include('ListActionsCell');
        expect(list).to.include("id: 'select'");
      });
    });
  }
});
