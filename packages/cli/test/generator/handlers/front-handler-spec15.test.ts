import { expect } from 'chai';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import YAML from 'yaml';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { validateGridElementsManagerTargets } from '../../../src/generator/handlers/front.handler.js';

function makeParentSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamBoundedContext',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
      {
        name: 'permissions',
        relationship: {
          aggregateName: 'IamPermission',
          avoidConstraint: true,
          field: '',
          modulePath: 'iam/permission',
          singularName: 'permission',
          type: 'one-to-many',
        },
        type: 'relationship',
        widget: { property: {} as never, type: 'grid-elements-manager' },
      },
    ],
    boundedContextName: 'iam',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'bounded-context',
    moduleNames: 'bounded-contexts',
    ...overrides,
  };
}

describe('SPEC-15 — validateGridElementsManagerTargets', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-spec15-${Date.now()}`);
    mkdirSync(tempDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });

  function writeChildYaml(content: object): void {
    const dir = join(tempDir, 'blueprint', 'iam');
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, 'permission.module.yaml'),
      YAML.stringify(content),
      'utf8',
    );
  }

  it('passes silently when there are no grid-elements-manager widgets', () => {
    const parent = makeParentSchema({ aggregateProperties: [{ name: 'id', type: 'id' }] });
    expect(() => validateGridElementsManagerTargets(parent, tempDir)).to.not.throw();
  });

  it('throws when the target child has no embedSupport', () => {
    writeChildYaml({
      aggregateName: 'IamPermission',
      aggregateProperties: [{ name: 'id', type: 'id' }],
      boundedContextName: 'iam',
      hasAuditing: false,
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'permission',
      moduleNames: 'permissions',
      // no front: { embedSupport: true }
    });

    expect(() =>
      validateGridElementsManagerTargets(makeParentSchema(), tempDir),
    ).to.throw(/has not declared front\.embedSupport: true/);
  });

  it('passes when the target child declares embedSupport: true AND detailMode: dialog', () => {
    writeChildYaml({
      aggregateName: 'IamPermission',
      aggregateProperties: [{ name: 'id', type: 'id' }],
      boundedContextName: 'iam',
      front: { detailMode: 'dialog', embedSupport: true },
      hasAuditing: false,
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'permission',
      moduleNames: 'permissions',
    });

    expect(() =>
      validateGridElementsManagerTargets(makeParentSchema(), tempDir),
    ).to.not.throw();
  });

  it('throws when target has embedSupport: true but NOT detailMode: dialog', () => {
    writeChildYaml({
      aggregateName: 'IamPermission',
      aggregateProperties: [{ name: 'id', type: 'id' }],
      boundedContextName: 'iam',
      front: { embedSupport: true },
      hasAuditing: false,
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'permission',
      moduleNames: 'permissions',
    });

    expect(() =>
      validateGridElementsManagerTargets(makeParentSchema(), tempDir),
    ).to.throw(/NOT front\.detailMode: dialog/);
  });

  it('warns and returns early when parent uses detailMode: dialog', () => {
    // The dialog-in-dialog combination is a warning, not an error — the
    // detail shell is not emitted in dialog mode anyway, so the widget is
    // skipped silently. We don't even need a child YAML for this case.
    const parent = makeParentSchema({
      front: { detailMode: 'dialog' },
    });

    expect(() =>
      validateGridElementsManagerTargets(parent, tempDir),
    ).to.not.throw();
  });

  it('throws when the relationship has no modulePath', () => {
    const parent = makeParentSchema({
      aggregateProperties: [
        {
          name: 'permissions',
          relationship: {
            aggregateName: 'IamPermission',
            avoidConstraint: true,
            field: '',
            modulePath: '',
            type: 'one-to-many',
          },
          type: 'relationship',
          widget: { property: {} as never, type: 'grid-elements-manager' },
        },
      ],
    });

    expect(() =>
      validateGridElementsManagerTargets(parent, tempDir),
    ).to.throw(/has no relationship\.modulePath|invalid target modulePath/);
  });
});
