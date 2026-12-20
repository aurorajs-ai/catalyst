/**
 * Generated frontend modules reach the table engine only through `@aurora`: the four templates
 * that emit table code (columns, list, actions cell, translations cell) import the rendering
 * helpers from the facade and never name `@tanstack/angular-table`, so an engine major is absorbed
 * inside `@aurora` instead of breaking every generated module.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';
import type { EmittedFiles } from '../../helpers/module-emission.ts';

import { emitModule } from '../../helpers/module-emission.ts';

const TABLE_TEMPLATES = [
  'sample.columns.ts',
  'features/sample-list.component.ts',
  'features/sample-list-actions-cell.component.ts',
  'features/sample-list-translations-cell.component.ts',
] as const;

const DIR = 'src/app/domains/admin/apps/iam/sample';

function schema(properties: ModuleDefinitionSchema['aggregateProperties']): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamSample',
    aggregateProperties: [{ name: 'id', nullable: false, primaryKey: true, type: 'id' }, ...properties],
    boundedContextName: 'iam',
    front: { detailMode: 'view' },
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'sample',
    moduleNames: 'samples',
  };
}

const RICH = schema([
  { isI18n: true, maxLength: 120, name: 'title', nullable: false, type: 'varchar' },
  { name: 'isActive', nullable: false, type: 'boolean' },
  { enumOptions: ['A', 'B'], name: 'kind', nullable: false, type: 'enum' },
  { name: 'startDate', nullable: true, type: 'date' },
]);

const PLAIN = schema([{ maxLength: 120, name: 'name', nullable: false, type: 'varchar' }]);

const file = (files: EmittedFiles, name: (typeof TABLE_TEMPLATES)[number]): string => {
  const content = files[`${DIR}/${name}`];
  expect(content, `${name} must be emitted`).to.be.a('string');
  return content;
};

describe('frontend codegen — table engine confined to @aurora', () => {
  it('emits no @tanstack/angular-table import in any of the four table templates', async () => {
    const files = await emitModule(RICH);

    for (const name of TABLE_TEMPLATES) {
      expect(file(files, name), name).to.not.include('@tanstack/angular-table');
    }
  });

  it('reads the render context of the actions and translations cells through the facade', async () => {
    const files = await emitModule(RICH);

    for (const name of [TABLE_TEMPLATES[2], TABLE_TEMPLATES[3]]) {
      const cell = file(files, name);
      expect(cell, name).to.match(
        /import\s*\{[^}]*\binjectAuroraRenderContext\b[^}]*\btype AuroraCellContext\b[^}]*\}\s*from\s*'@aurora'/s,
      );
      expect(cell, name).to.include('injectAuroraRenderContext<AuroraCellContext<IamSample>>()');
    }
  });

  it('renders the list and the boolean/enum/date columns with auroraRenderComponent from @aurora', async () => {
    const files = await emitModule(RICH);
    const columns = file(files, TABLE_TEMPLATES[0]);
    const list = file(files, TABLE_TEMPLATES[1]);

    expect(columns).to.match(/import\s*\{[^}]*\bauroraRenderComponent\b[^}]*\}\s*from\s*'@aurora'/s);
    expect(columns).to.include('auroraRenderComponent(BooleanCell');
    expect(columns).to.include('auroraRenderComponent(EnumCell');
    expect(columns).to.include('auroraRenderComponent(DateCell');
    expect(columns).to.not.include('flexRenderComponent');
    expect(list).to.match(/import\s*\{[^}]*\bauroraRenderComponent\b[^}]*\}\s*from\s*'@aurora'/s);
    expect(list).to.include('auroraRenderComponent(HeadSelection)');
    expect(list).to.not.include('flexRenderComponent');
  });

  it('imports neither BooleanCell nor auroraRenderComponent in the columns of a boolean-free aggregate', async () => {
    const columns = file(await emitModule(PLAIN), TABLE_TEMPLATES[0]);

    expect(columns).to.not.include('BooleanCell');
    expect(columns).to.not.include('auroraRenderComponent');
  });
});
