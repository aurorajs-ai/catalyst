/**
 * Frontend emission planner — the list and detail components follow the `ui`
 * layer of the operations they cannot compile without (retire-unconsumed-auth-api).
 *
 * `<MOD>_LIST_CONFIG` omits `queryPagination` when `paginate` is excluded and
 * `<MOD>_DETAIL_CONFIG` omits `queryObject` when `findById` is, while
 * `useGraphqlList` / `useGraphqlDetail` require both. A list (or detail)
 * component built over such a config does not compile, so the planner does not
 * write it and nothing else may reference it.
 */

import { expect } from 'chai';

import type { EmittedFiles } from '../../helpers/module-emission.ts';

import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.ts';
import { emitModule } from '../../helpers/module-emission.ts';

type Fixtures = ReturnType<typeof excludedCreateFixtures>;
type Mode = keyof Fixtures;

const MODS: Record<Mode, string> = { 'dialog-mode': 'baseline-dialog', 'view-mode': 'baseline-view' };

const featuresDir = (mode: Mode): string => `src/app/domains/admin/apps/iam/${MODS[mode]}/features`;
const listFile = (mode: Mode): string => `${featuresDir(mode)}/${MODS[mode]}-list.component.ts`;
const detailFile = (mode: Mode): string => `${featuresDir(mode)}/${MODS[mode]}-detail.component.ts`;
const actionsCellFile = (mode: Mode): string => `${featuresDir(mode)}/${MODS[mode]}-list-actions-cell.component.ts`;
const formFile = (mode: Mode): string => `${featuresDir(mode)}/${MODS[mode]}-form.component.ts`;
const barrelFile = (mode: Mode): string => `${featuresDir(mode)}/index.ts`;

const frontendEntries = (files: EmittedFiles): Array<[string, string]> =>
  Object.entries(files).filter(([filePath]) => filePath.startsWith('src/app/'));

async function emit(mode: Mode, excluded: Parameters<typeof excludedCreateFixtures>[0]): Promise<EmittedFiles> {
  return emitModule(excludedCreateFixtures(excluded)[mode]);
}

describe('frontend emission planner — list and detail components follow paginate / findById (ui)', () => {
  for (const mode of ['view-mode', 'dialog-mode'] as const) {
    describe(mode, () => {
      it('baseline: with nothing excluded the list component is emitted and exported', async () => {
        const files = await emit(mode, []);

        expect(files).to.have.property(listFile(mode));
        expect(files[barrelFile(mode)]).to.include('ListComponent');
      });

      it('paginate excluded: writes no list component, exports none and no file imports it', async () => {
        const files = await emit(mode, ['paginate']);

        expect(files).to.not.have.property(listFile(mode));
        expect(files[barrelFile(mode)]).to.not.include('ListComponent');

        for (const [filePath, content] of frontendEntries(files)) {
          expect(content, `${filePath} imports the missing list component`).to.not.match(/-list\.component['"]/);
        }
      });

      it('paginate excluded from [rest] only: the list component is still emitted', async () => {
        const files = await emit(mode, [{ layers: ['rest'], operation: 'paginate' }]);

        expect(files).to.have.property(listFile(mode));
      });
    });
  }

  for (const mode of ['view-mode', 'dialog-mode'] as const) {
    it(`${mode}, findById excluded: the actions cell offers no edit and the list wires none`, async () => {
      const files = await emit(mode, ['findById']);
      const cell = files[actionsCellFile(mode)];

      expect(cell).to.be.a('string');
      expect(cell).to.not.include('onRequestEdit');
      expect(cell).to.not.include('lucidePencil');
      expect(files[listFile(mode)]).to.not.include('onRequestEdit');
    });

    it(`${mode}, nothing excluded: the actions cell offers edit and the list wires it`, async () => {
      const files = await emit(mode, []);

      expect(files[actionsCellFile(mode)]).to.include('onRequestEdit');
      expect(files[actionsCellFile(mode)]).to.include('lucidePencil');
      expect(files[listFile(mode)]).to.include('onRequestEdit');
    });
  }

  describe('view-mode, findById excluded', () => {
    it('baseline: the detail component is emitted and exported', async () => {
      const files = await emit('view-mode', []);

      expect(files).to.have.property(detailFile('view-mode'));
      expect(files[barrelFile('view-mode')]).to.include('DetailComponent');
    });

    it('writes no detail component, exports none and no file imports it', async () => {
      const files = await emit('view-mode', ['findById']);

      expect(files).to.not.have.property(detailFile('view-mode'));
      expect(files[barrelFile('view-mode')]).to.not.include('DetailComponent');

      for (const [filePath, content] of frontendEntries(files)) {
        expect(content, `${filePath} imports the missing detail component`).to.not.match(/-detail\.component['"]/);
      }
    });

    it('keeps the list component and removes its New button, whose route needs the detail component', async () => {
      const files = await emit('view-mode', ['findById']);
      const list = files[listFile('view-mode')];

      expect(list).to.be.a('string');
      expect(list).to.not.include('routerLink');
      expect(list).to.not.include('RouterLink');
    });

    it('excluded from [rest] only: the detail component is still emitted', async () => {
      const files = await emit('view-mode', [{ layers: ['rest'], operation: 'findById' }]);

      expect(files).to.have.property(detailFile('view-mode'));
    });
  });

  describe('dialog-mode, findById excluded', () => {
    it('keeps the list over a plain useGraphqlList: no shell, no detail config', async () => {
      const files = await emit('dialog-mode', ['findById']);
      const list = files[listFile('dialog-mode')];

      expect(list).to.be.a('string');
      expect(list).to.not.include('useAggregateShell');
      expect(list).to.not.include('_DETAIL_CONFIG');
      expect(list).to.include('useGraphqlList');
    });

    it('writes no form component either: no affordance is left to open its dialog', async () => {
      const files = await emit('dialog-mode', ['findById']);

      expect(files).to.not.have.property(formFile('dialog-mode'));
      expect(files[barrelFile('dialog-mode')]).to.not.include('form.component');
    });

    it('excluded from [rest] only: the list still goes through the aggregate shell', async () => {
      const files = await emit('dialog-mode', [{ layers: ['rest'], operation: 'findById' }]);

      expect(files[listFile('dialog-mode')]).to.include('useAggregateShell');
      expect(files).to.have.property(formFile('dialog-mode'));
    });
  });
});
