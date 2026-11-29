/**
 * T-217: the generated `<mod>ListResolver` loads the `<rel>Options` of each
 * selector relation under the SAME condition the list component uses to read
 * them (`dialogNeedsRelational`): the form opens in a dialog AND at least one
 * create/update affordance remains. With a page form the component ignores
 * the options, so loading them costs one query per relation per visit and
 * demands read permission on the target module for nothing.
 *
 * New and Detail resolvers feed the form page and always load the options.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const TEMPLATE_RESOLVERS = `${getTemplatesDir()}/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`;

/** Fixture with one many-to-one `search-select` relation (options: `permissionOptions`). */
function renderResolvers(
  detailMode: 'dialog' | 'view',
  excludedOperations?: ModuleDefinitionSchema['excludedOperations'],
): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const base = loadSchema('iam', 'label-with-relation');
    const schema = {
      ...base,
      excludedOperations,
      front: { ...base.front, detailMode },
    } as ModuleDefinitionSchema;

    return render(TEMPLATE_RESOLVERS, {
      gender: GENDER,
      genderKey: 'M',
      i18nStrategy: schema.i18nStrategy ?? 'embedded',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    });
  } finally {
    process.chdir(previous);
  }
}

function block(out: string, name: string): string {
  const match = out.match(new RegExp(`export const labelWithRelation${name}Resolver[\\s\\S]*?\\n};`));
  expect(match, `${name}Resolver must be present`).to.not.be.null;
  return match![0];
}

describe('frontend codegen — ListResolver relation options gate (T-217)', () => {
  it('page form: ListResolver emits no option loaders, type field or forkJoin entry', () => {
    const list = block(renderResolvers('view'), 'List');

    expect(list).to.include('pagination: DataTableData<IamLabelWithRelation> | undefined;');
    expect(list).to.not.include('permissionOptions');
    expect(list).to.not.include('PERMISSION_LIST_CONFIG');
    expect(list).to.include('return forkJoin({ pagination: pagination$, workingState: of(workingState) });');
  });

  it('page form: New and Detail resolvers still load the options', () => {
    const out = renderResolvers('view');

    for (const name of ['New', 'Detail']) {
      const resolver = block(out, name);
      expect(resolver, name).to.include('permissionOptions: IamPermission[];');
      expect(resolver, name).to.include('const permissionOptions$ = queryGet(');
      expect(resolver, name).to.include('permissionOptions: permissionOptions$');
    }
  });

  it('dialog form: ListResolver keeps the option loaders the list component reads', () => {
    const list = block(renderResolvers('dialog'), 'List');

    expect(list).to.include('permissionOptions: IamPermission[];');
    expect(list).to.include('const permissionOptions$ = queryGet(');
    expect(list).to.include(
      'return forkJoin({ pagination: pagination$, workingState: of(workingState), permissionOptions: permissionOptions$ });',
    );
  });

  // add-excluded-operation-layers: the dialog affordances belong to the `ui` layer.
  it('dialog form with create excluded from [api, ui] and updateById excluded: no dialog, so no options are loaded', () => {
    const list = block(
      renderResolvers('dialog', [{ layers: ['api', 'ui'], operation: 'create' }, 'updateById']),
      'List',
    );

    expect(list).to.not.include('permissionOptions');
    expect(list).to.include('return forkJoin({ pagination: pagination$, workingState: of(workingState) });');
  });

  it('dialog form with create excluded from [api] only and updateById excluded: the New affordance stays, so the options are loaded', () => {
    const list = block(
      renderResolvers('dialog', [{ layers: ['api'], operation: 'create' }, 'updateById']),
      'List',
    );

    expect(list).to.include('permissionOptions: IamPermission[];');
    expect(list).to.include(
      'return forkJoin({ pagination: pagination$, workingState: of(workingState), permissionOptions: permissionOptions$ });',
    );
  });

  it('dialog form with create and updateById excluded: no dialog is emitted, so no options are loaded', () => {
    const list = block(renderResolvers('dialog', ['create', 'updateById']), 'List');

    expect(list).to.not.include('permissionOptions');
    expect(list).to.include('return forkJoin({ pagination: pagination$, workingState: of(workingState) });');
  });
});
