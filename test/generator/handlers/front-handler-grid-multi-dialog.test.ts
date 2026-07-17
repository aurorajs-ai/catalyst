/**
 * complete-m2m-dialog-mode-emission — group 1 (D1.2): GSME + dialog fail-fast.
 *
 * `grid-select-multiple-elements` (GSME) renders as a `<section hlmCard>`
 * manager in the detail shell, which dialog mode never emits. Declaring the
 * widget on a `front.detailMode: 'dialog'` aggregate used to `console.warn`
 * and silently skip the widget (drop of declared intent). This suite pins the
 * new fail-fast behavior: the codegen throws an actionable error naming the
 * offending `<bc>/<module>.<property>` BEFORE any file is written, and the
 * SAME aggregate in `view` mode is unaffected (no-regression, task 1.4).
 *
 * `validateGridMultiNotInDialog` is a pure schema check (mirrors the existing
 * `validateGridElementsManagerTargets` SPEC-15 pattern in the same file) —
 * no disk/template rendering required to exercise it, and it runs BEFORE
 * `generateFromTemplate` in `generateModuleFiles`, so throwing here already
 * guarantees no module files are written for the aggregate.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { validateGridMultiNotInDialog } from '../../../src/generator/handlers/front.handler.js';

function makeSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'ProductionPlanningEquipment',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
      {
        name: 'processes',
        nullable: true,
        relationship: {
          aggregateName: 'ProductionPlanningProcess',
          avoidConstraint: false,
          field: '',
          modulePath: 'production-planning/process',
          singularName: 'process',
          type: 'many-to-many',
        },
        type: 'relationship',
        widget: { property: {} as never, type: 'grid-select-multiple-elements' },
      },
    ],
    boundedContextName: 'production-planning',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'equipment',
    moduleNames: 'equipments',
    ...overrides,
  };
}

describe('validateGridMultiNotInDialog — GSME + dialog fail-fast (D1.2)', () => {
  it('throws when a dialog-mode aggregate declares a grid-select-multiple-elements m2m property', () => {
    const schema = makeSchema({ front: { detailMode: 'dialog' } });

    expect(() => validateGridMultiNotInDialog(schema)).to.throw();
  });

  it('the error names <bc>/<module>.<property>', () => {
    const schema = makeSchema({ front: { detailMode: 'dialog' } });

    expect(() => validateGridMultiNotInDialog(schema)).to.throw(
      /production-planning\/equipment\.processes/,
    );
  });

  it('the error states that the widget requires front.detailMode: view', () => {
    const schema = makeSchema({ front: { detailMode: 'dialog' } });

    expect(() => validateGridMultiNotInDialog(schema)).to.throw(
      /front\.detailMode: 'view'/,
    );
  });

  it('the error lists the two remedies (m2m select widgets, or switch to view)', () => {
    const schema = makeSchema({ front: { detailMode: 'dialog' } });

    expect(() => validateGridMultiNotInDialog(schema)).to.throw(
      /multiple-select/,
    );
    expect(() => validateGridMultiNotInDialog(schema)).to.throw(
      /multiple-search-select/,
    );
    expect(() => validateGridMultiNotInDialog(schema)).to.throw(
      /async-multiple-search-select/,
    );
    expect(() => validateGridMultiNotInDialog(schema)).to.throw(
      /front\.detailMode/,
    );
  });

  // Task 1.4 — no-regression: the SAME aggregate in view mode (default) must
  // not throw. The manager still renders in the detail shell (unchanged
  // template behavior — not re-asserted here, see the pivot/list template
  // suites).
  it('does NOT throw for the same aggregate in view mode', () => {
    const schema = makeSchema({ front: { detailMode: 'view' } });

    expect(() => validateGridMultiNotInDialog(schema)).to.not.throw();
  });

  it('does NOT throw when front.detailMode is unset (defaults to view)', () => {
    const schema = makeSchema();

    expect(() => validateGridMultiNotInDialog(schema)).to.not.throw();
  });

  it('does NOT throw for a dialog-mode aggregate with no grid-select-multiple-elements property', () => {
    const schema = makeSchema({
      aggregateProperties: [{ name: 'id', nullable: false, primaryKey: true, type: 'id' }],
      front: { detailMode: 'dialog' },
    });

    expect(() => validateGridMultiNotInDialog(schema)).to.not.throw();
  });
});
