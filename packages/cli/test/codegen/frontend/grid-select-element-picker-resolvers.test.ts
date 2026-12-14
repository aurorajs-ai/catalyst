/**
 * grid-select-element server-paginated picker — resolvers and linked labels.
 *
 * The picker pages its target on demand, so the resolvers preload no option list for it. The label
 * of the record's linked value is reloaded by id (`with<Mod>LinkedLabels`, through `queryPaginate`)
 * only when the target label reads a relation path; a flat target needs no reload because the
 * record already selects every scalar of the target.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const MODULE = 'frontend/module/__module_name__';
const T_RESOLVERS = `${MODULE}/data-access/__module_name__.resolvers.ts.eta`;
const T_LIST = `${MODULE}/features/__module_name__-list.component.ts.eta`;

type Override = (schema: ModuleDefinitionSchema) => ModuleDefinitionSchema;

function renderTemplate(
  template: string,
  module: string,
  override: Override = (schema) => schema,
): { out: string; schema: ModuleDefinitionSchema } {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const schema = override(loadSchema('iam', module));
    const out = render(template, {
      gender: GENDER,
      genderKey: 'M',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    });
    return { out, schema };
  } finally {
    process.chdir(previous);
  }
}

/**
 * dotted-consumer in dialog mode with the given widgets. `reviewerId` is pointed at the relation-path
 * target too, so an async to-one qualifies for the reload next to the others.
 */
const consumerWithPicker =
  (widgets: Record<string, string>): Override =>
  (schema) => ({
    ...schema,
    aggregateProperties: schema.aggregateProperties.map((p) => {
      const withWidget = widgets[p.name] ? { ...p, widget: { ...p.widget, type: widgets[p.name] } } : p;
      return p.name === 'reviewerId'
        ? { ...withWidget, relationship: { ...p.relationship, aggregateName: 'IamDottedTarget', modulePath: 'iam/dotted-target' } }
        : withWidget;
    }),
    front: { ...schema.front, detailMode: 'dialog' },
  }) as ModuleDefinitionSchema;

const RESOLVER_STUBS: Record<string, string> = {
  '/iam/picker-view/data-access/picker-view.detail-config.ts': `
import type { TypedDocumentNode } from '@apollo/client/core';
import type { IamPickerView } from '@src/src/app/aurora.types';
export const PICKER_VIEW_DETAIL_CONFIG = {
  objectKey: 'object' as const,
  queryObject: {} as unknown as TypedDocumentNode<{ object: IamPickerView | null }, unknown>,
} as const;
`,
  '/iam/picker-view/data-access/picker-view.list-config.ts': `
export const PICKER_VIEW_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
`,
  '/iam/picker-view/picker-view.columns.ts': `
export declare function getPickerViewStandaloneColumns(): unknown[];
`,
  '/iam/dotted-target/data-access.ts': `
export const DOTTED_TARGET_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
`,
  '/iam/permission/data-access.ts': `
export const PERMISSION_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
`,
};

const TARGET_TYPES_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export type IamPermission = { id: string; name?: string | null };
  export type IamDottedTarget = { id: string; code?: string | null };
  export interface IamPickerView {
    target?: IamDottedTarget | null;
  }
}
`;

describe('frontend codegen — grid-select-element resolvers and linked labels', () => {
  describe('no option pre-load', () => {
    it('the detail and list resolvers emit no option loader and no target query for the widget', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'bounded-context');

      expect(out).to.not.include('permissionOptions');
      expect(out).to.not.include('PERMISSION_LIST_CONFIG');
      expect(out).to.not.match(/\bqueryGet\b/);
      expect(out).to.not.include('forkJoin({ item');
    });

    it('a flat target emits no linked-label reload', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'bounded-context');

      expect(out).to.not.include('LinkedLabels');
    });

    it('keeps the option loader of a sync widget next to the picker in dialog mode', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'picker-dialog');

      expect(out).to.include('const tenantOptions$ = queryGet(');
      expect(out).to.not.include('roleOptions');
      expect(out).to.not.include('permissionOptions');
      expect(out).to.include('return forkJoin({ pagination: pagination$, workingState: of(workingState), tenantOptions: tenantOptions$ });');
    });
  });

  describe('linked-label reload through queryPaginate', () => {
    it('reloads a relation-path target by id with its relations and a limit equal to the id count', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'picker-view');

      expect(out).to.include('export function withPickerViewLinkedLabels(');
      expect(out).to.include("keys: readonly ('target')[] = ['target'],");
      expect(out).to.include('const targetIds = keys.includes(\'target\') && item.target ? [item.target.id] : [];');
      expect(out).to.include(
        'queryPaginate<IamDottedTarget>(DOTTED_TARGET_LIST_CONFIG.queryPagination, DOTTED_TARGET_LIST_CONFIG.paginationKey, {',
      );
      expect(out).to.include('query: { where: { id: { in: targetIds } }, relations: { tenant: true }, limit: targetIds.length },');
      expect(out).to.include('}).pipe(map((d) => d.rows))');
      expect(out).to.not.include('queryGet');
      expect(out).to.not.include('permissionIds');
    });

    it('pipes the detail and the translation guide records through the reload', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'picker-view');

      expect(out).to.match(/pickerViewDetailResolver: ResolveFn<IamPickerView \| null> =/);
      expect(out).to.include('switchMap((item) => withPickerViewLinkedLabels(injector, item)),');
      expect(out).to.match(/import \{[^}]*\bswitchMap\b[^}]*\} from 'rxjs'/);
      expect(out).to.match(/import \{[^}]*\bforkJoin\b[^}]*\} from 'rxjs'/);
      expect(out).to.match(/import \{ DOTTED_TARGET_LIST_CONFIG \} from '\.\.\/\.\.\/dotted-target\/data-access'/);
    });

    it('typechecks', () => {
      const { out, schema } = renderTemplate(T_RESOLVERS, 'picker-view');

      const diagnostics = typecheckRenderedFrontend({
        extraAmbient: TARGET_TYPES_AMBIENT,
        fileName: '/iam/picker-view/data-access/picker-view.resolvers.ts',
        schema,
        siblingFiles: RESOLVER_STUBS,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('dialog-mode edit reload', () => {
    it('includes the key of the widget next to the many-to-many one, and leaves the async to-one out', () => {
      const { out } = renderTemplate(
        T_LIST,
        'dotted-consumer',
        consumerWithPicker({
          partners: WidgetType.MULTIPLE_SEARCH_SELECT,
          reviewerId: WidgetType.ASYNC_SEARCH_SELECT,
          targetId: WidgetType.GRID_SELECT_ELEMENT,
        }),
      );

      expect(out).to.match(
        /withDottedConsumerLinkedLabels\(this\.injector, await this\.shell\.fetchForEdit\(dottedConsumer\.id, \{[\s\S]*?\}\), \['partners', 'target'\]\)/,
      );
    });

    it('reloads when the widget is the only qualifying property', () => {
      const { out } = renderTemplate(
        T_LIST,
        'dotted-consumer',
        consumerWithPicker({
          partners: WidgetType.MULTIPLE_SELECT,
          reviewerId: WidgetType.SEARCH_SELECT,
          targetId: WidgetType.GRID_SELECT_ELEMENT,
        }),
      );

      expect(out).to.match(/withDottedConsumerLinkedLabels\(this\.injector, await this\.shell\.fetchForEdit\(dottedConsumer\.id[^\n]*\n[^\n]*\n\s*\}\)\),?\n/);
      expect(out).to.not.include("['target']");
    });

    it('sends no reload for a flat target', () => {
      const { out } = renderTemplate(T_LIST, 'picker-dialog');

      expect(out).to.not.include('LinkedLabels');
    });
  });

  describe('the record query loads the relation of the widget', () => {
    const asI18n: Override = (schema) => ({
      ...schema,
      aggregateProperties: schema.aggregateProperties.map((p) => (p.name === 'name' ? { ...p, isI18n: true } : p)),
    });

    it('the detail resolver names every widget relation in constraint.relations', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'picker-view');

      expect(out).to.match(/queryFindById\(queryObject, objectKey, id, \{\n\s+constraint: \{ relations: \{ permission: true, target: true \} \},/);
    });

    it('the i18n-new resolver names them too', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'picker-view', asI18n);

      expect(out).to.match(/Content-Language': environment\.lang\.base \},\n\s+constraint: \{ relations: \{ permission: true, target: true \} \},/);
    });

    it('puts the widget keys beside the many-to-many ones', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'dotted-consumer', consumerWithPicker({ targetId: WidgetType.GRID_SELECT_ELEMENT }));

      expect(out).to.include('constraint: { relations: { partners: true, target: true } },');
    });

    it('keeps the relation a plain key on a tenant-scoped consumer, with no nested node', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'picker-view', (schema) => ({ ...schema, hasTenant: true }));

      expect(out).to.include('constraint: { relations: { permission: true, target: true } },');
      expect(out).to.not.match(/constraint: \{ relations: \{[^}]*\{/);
    });

    it('does not add the widget relation to the list query', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'picker-dialog');
      const listResolver = out.slice(out.indexOf('pickerDialogListResolver'), out.indexOf('pickerDialogNewResolver'));

      expect(listResolver).to.include('pagination$');
      expect(listResolver).to.not.match(/\b(permission|role): true/);
    });

    it('the dialog-mode edit fetch names the widget relations beside the many-to-many ones', () => {
      const { out } = renderTemplate(
        T_LIST,
        'dotted-consumer',
        consumerWithPicker({ partners: WidgetType.MULTIPLE_SELECT, reviewerId: WidgetType.SEARCH_SELECT, targetId: WidgetType.GRID_SELECT_ELEMENT }),
      );

      expect(out).to.include('constraint: { relations: { partners: true, target: true } },');
    });

    it('the dialog-mode edit fetch creates the relations object when the module has no many-to-many key', () => {
      const { out } = renderTemplate(T_LIST, 'picker-dialog');

      expect(out).to.include('constraint: { relations: { permission: true, role: true } },');
    });

    it('keeps the widget relations out of the interactive list query', () => {
      const { out } = renderTemplate(T_LIST, 'picker-dialog');

      expect(out).to.not.match(/relations: \(\) => \(\{[^}]*\b(permission|role): true/);
    });
  });

  /* An async-search-select pages its options, so a stored value off the first page is labelled only
     from the record: the record query names its many-to-one like the picker's. */
  describe('the record query loads the relation of an async-search-select', () => {
    it('the detail resolver names it after the picker one', () => {
      const { out } = renderTemplate(
        T_RESOLVERS,
        'dotted-consumer',
        consumerWithPicker({ reviewerId: WidgetType.ASYNC_SEARCH_SELECT, targetId: WidgetType.GRID_SELECT_ELEMENT }),
      );

      expect(out).to.include('constraint: { relations: { partners: true, target: true, reviewer: true } },');
    });

    it('the detail resolver names it when it is the only to-one widget that needs it', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'dotted-consumer', consumerWithPicker({ reviewerId: WidgetType.ASYNC_SEARCH_SELECT }));

      expect(out).to.include('constraint: { relations: { partners: true, reviewer: true } },');
    });

    it('does not add it to the list resolver query', () => {
      const { out } = renderTemplate(T_RESOLVERS, 'dotted-consumer', consumerWithPicker({ reviewerId: WidgetType.ASYNC_SEARCH_SELECT }));
      const listResolver = out.slice(out.indexOf('dottedConsumerListResolver'), out.indexOf('dottedConsumerNewResolver'));

      expect(listResolver).to.include('pagination$');
      expect(listResolver).to.not.include('reviewer: true');
    });

    it('adds no singular key for an async-multiple-search-select, already named as a many-to-many', () => {
      const { out } = renderTemplate(
        T_RESOLVERS,
        'dotted-consumer',
        consumerWithPicker({ partners: WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT }),
      );

      expect(out).to.include('constraint: { relations: { partners: true } },');
    });

    it('the dialog-mode edit fetch names it', () => {
      const { out } = renderTemplate(T_LIST, 'dotted-consumer', consumerWithPicker({ reviewerId: WidgetType.ASYNC_SEARCH_SELECT }));

      expect(out).to.include('constraint: { relations: { partners: true, reviewer: true } },');
      expect(out).to.not.match(/relations: \(\) => \(\{[^}]*\breviewer: true/);
    });

    it('the dialog-mode edit seeds the linked record into its options before it opens the dialog', () => {
      const { out } = renderTemplate(T_LIST, 'dotted-consumer', consumerWithPicker({ reviewerId: WidgetType.ASYNC_SEARCH_SELECT }));

      expect(out).to.match(/\}\);\n {4}this\.reviewer\.seed\(obj\.reviewer\);\n {4}this\.dialogInitial\.set\(obj\);/);
    });

    it('the dialog-mode edit seeds from a record that the linked-label reload can return as null', () => {
      const { out } = renderTemplate(
        T_LIST,
        'dotted-consumer',
        consumerWithPicker({ reviewerId: WidgetType.ASYNC_SEARCH_SELECT, targetId: WidgetType.GRID_SELECT_ELEMENT }),
      );

      expect(out).to.include('this.reviewer.seed(obj?.reviewer);\n    this.dialogInitial.set(obj);');
    });

    it('the dialog-mode edit seeds no async-multiple-search-select, which labels its values from the record', () => {
      const { out } = renderTemplate(T_LIST, 'dotted-consumer', consumerWithPicker({ partners: WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT }));

      expect(out).to.not.match(/this\.partners?\.seed\(/);
    });
  });
});
