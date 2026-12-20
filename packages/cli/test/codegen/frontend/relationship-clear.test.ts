/**
 * Optional-relation clear button — `select`, `search-select` and `async-search-select` partials.
 *
 * `showClear` is the complement of the required marker: a relation that may be null (the default)
 * binds `showClear` so the user can empty it; one that declares `nullable: false` does not. The
 * `select` partial renders `<au-select>` (not `hlm-select`) because the Spartan trigger is a
 * `<button>` and cannot host a nested clear button.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Property } from '../../../src/generator/domain/model.ts';

import { render } from '../../../src/generator/engine/template-engine.ts';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');

type Widget = 'async-search-select' | 'search-select' | 'select';

function permissionFk(widget: Widget, nullable?: boolean): Property {
  return {
    name: 'permissionId',
    nullable,
    relationship: {
      aggregateName: 'IamPermission',
      field: 'permission',
      modulePath: 'iam/permission',
      type: 'many-to-one',
    } as Property['relationship'],
    type: 'id',
    widget: { type: widget } as Property['widget'],
  };
}

function renderPartial(widget: Widget, property: Property): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return render(`partials/relationships/${widget}.eta`, {
      colSpan: 'col-span-12',
      propCamel: property.name,
      propLabel: 'iam.demo.PermissionId',
      property,
    });
  } finally {
    process.chdir(previous);
  }
}

const TAG: Record<Widget, string> = {
  'async-search-select': 'au-async-search-select',
  'search-select': 'au-search-select',
  select: 'au-select',
};

describe('frontend codegen — clear button on optional relations', () => {
  for (const widget of ['select', 'search-select', 'async-search-select'] as const) {
    describe(`${widget}.eta`, () => {
      it('carries the showClear attribute when the property does not declare nullable: false', () => {
        const re = new RegExp(`<${TAG[widget]}[\\s\\S]*\\n\\s+showClear\\n`);
        expect(renderPartial(widget, permissionFk(widget, true))).to.match(re);
        expect(renderPartial(widget, permissionFk(widget))).to.match(re);
      });

      it('carries no showClear attribute when the property declares nullable: false', () => {
        const out = renderPartial(widget, permissionFk(widget, false));

        expect(out).to.not.include('showClear');
        expect(out).to.include('aria-required="true"');
      });
    });
  }

  describe('select.eta renders <au-select>', () => {
    it('binds inputId, formField, the pipe-adapted options and the placeholder', () => {
      const out = renderPartial('select', permissionFk('select', true));

      expect(out).to.include('<au-select');
      expect(out).to.include(`[inputId]="'permissionId'"`);
      expect(out).to.include('[formField]="signalForm.permissionId"');
      expect(out).to.include(`[options]="permissionOptions() | toOptions:'{code} - {name}'"`);
      expect(out).to.include(`[placeholder]="t('Select')"`);
      expect(out).to.not.include('hlm-select');
      expect(out).to.not.include('ItemToString');
    });
  });
});
