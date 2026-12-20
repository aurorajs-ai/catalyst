/**
 * grid-select-element server-paginated picker — partial and form contract.
 *
 * The partial emits `<au-grid-select-element>` fed by the picker inputs of the form
 * (`<rel>Data`, `<rel>Loading`, `<rel>Columns`), labelled by `<rel>DisplayWith`, and re-emitting
 * `(stateChange)` through `<rel>StateChange`. The form and the form-embed declare those members and
 * no `<rel>Options`: the owner of the form's data requests pages on demand.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.ts';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const FEATURES = 'frontend/module/__module_name__/features';
const T_FORM = `${FEATURES}/__module_name__-form.component.ts.eta`;
const T_FORM_EMBED = `${FEATURES}/__module_name__-form-embed.component.ts.eta`;

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function renderModule(template: string, moduleName: string): { out: string; schema: ModuleDefinitionSchema } {
  return withFixturesCwd(() => {
    const schema = loadSchema('iam', moduleName);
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
  });
}

function permissionFk(nullable?: boolean): Property {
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
    widget: { type: 'grid-select-element' } as Property['widget'],
  };
}

function renderPartial(property: Property): string {
  return withFixturesCwd(() =>
    render('partials/relationships/grid-select-element.eta', {
      colSpan: 'col-span-12',
      propCamel: property.name,
      propLabel: 'iam.pickerView.PermissionId',
      property,
    }),
  );
}

/** The target type as graphql-codegen emits it: a type alias, assignable to `Record<string, unknown>`. */
const TARGET_TYPES_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export type IamPermission = { id: string; code?: string | null; name?: string | null };
  export type IamRole = { id: string; name?: string | null };
  export type IamTenant = { id: string; name?: string | null };
  export type IamDottedTarget = { id: string; code?: string | null };
}
`;

describe('frontend codegen — grid-select-element server-paginated picker', () => {
  describe('partials/relationships/grid-select-element.eta', () => {
    it('emits <au-grid-select-element> bound to the picker inputs, the record entity and the label function', () => {
      const out = renderPartial(permissionFk(true));

      expect(out).to.include('<au-grid-select-element');
      expect(out).to.include('[formField]="signalForm.permissionId"');
      expect(out).to.include('[data]="permissionData()"');
      expect(out).to.include('[loading]="permissionLoading()"');
      expect(out).to.include('[columns]="permissionColumns()"');
      expect(out).to.include('[selected]="initial()?.permission"');
      expect(out).to.include('[displayWith]="permissionDisplayWith"');
      expect(out).to.include('(stateChange)="permissionStateChange.emit($event)"');
      expect(out).to.include('[emptyMessage]="t(\'NoResults\')"');
      expect(out).to.not.include('aurora-grid-select-element');
      expect(out).to.not.include('[options]');
    });

    it('carries the showClear attribute when the property does not declare nullable: false', () => {
      expect(renderPartial(permissionFk(true))).to.match(/<au-grid-select-element[\s\S]*\n\s+showClear\n/);
      expect(renderPartial(permissionFk())).to.match(/<au-grid-select-element[\s\S]*\n\s+showClear\n/);
    });

    it('carries no showClear attribute when the property declares nullable: false', () => {
      const out = renderPartial(permissionFk(false));

      expect(out).to.not.include('showClear');
      expect(out).to.include('aria-required="true"');
    });
  });

  describe('form component', () => {
    it('declares the picker inputs, the state output and the label function, and no options input', () => {
      const { out } = renderModule(T_FORM, 'bounded-context');

      expect(out).to.include('readonly permissionData = input<DataTableData<IamPermission>>({ count: 0, total: 0, rows: [] });');
      expect(out).to.include('readonly permissionLoading = input<boolean>(false);');
      expect(out).to.include('readonly permissionColumns = input<DataTableColumnDef<IamPermission>[]>([]);');
      expect(out).to.include('readonly permissionStateChange = output<ServerTableState>();');
      expect(out).to.include(
        "protected readonly permissionDisplayWith = (entity: IamPermission): string => expandDisplayFieldTemplate('{code} - {name}', entity);",
      );
      expect(out).to.not.include('permissionOptions');
    });

    it('imports the picker types and the label helper from @aurora', () => {
      const { out } = renderModule(T_FORM, 'bounded-context');

      expect(out).to.match(/import \{[^}]*\bexpandDisplayFieldTemplate\b[^}]*\} from '@aurora'/);
      expect(out).to.match(/import \{[^}]*\btype DataTableData\b[^}]*\} from '@aurora'/);
      expect(out).to.match(/import \{[^}]*\btype ServerTableState\b[^}]*\} from '@aurora'/);
    });

    it('typechecks', () => {
      const { out, schema } = renderModule(T_FORM, 'bounded-context');

      const diagnostics = typecheckRenderedFrontend({
        extraAmbient: TARGET_TYPES_AMBIENT,
        fileName: '/iam/bounded-context/features/bounded-context-form.component.ts',
        schema,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('keeps the options input of the widgets that still load a full list', () => {
      const { out } = renderModule(T_FORM, 'picker-dialog');

      expect(out).to.include('readonly tenantOptions = input<IamTenant[]>([]);');
      expect(out).to.not.include('roleOptions');
      expect(out).to.not.include('permissionOptions');
    });
  });

  describe('form-embed component', () => {
    it('declares the picker members of the rendered relation and none for the embed parent FK', () => {
      const { out } = renderModule(T_FORM_EMBED, 'picker-dialog');

      expect(out).to.include('readonly roleData = input<DataTableData<IamRole>>({ count: 0, total: 0, rows: [] });');
      expect(out).to.include('readonly roleLoading = input<boolean>(false);');
      expect(out).to.include('readonly roleColumns = input<DataTableColumnDef<IamRole>[]>([]);');
      expect(out).to.include('readonly roleStateChange = output<ServerTableState>();');
      expect(out).to.include(
        "protected readonly roleDisplayWith = (entity: IamRole): string => expandDisplayFieldTemplate('{name}', entity);",
      );
      expect(out).to.not.include('roleOptions');
      expect(out).to.not.include('permissionData');
      expect(out).to.include('readonly tenantOptions = input<IamTenant[]>([]);');
      expect(out).to.match(/import \{[^}]*\bexpandDisplayFieldTemplate\b[^}]*\} from '@aurora'/);
    });

    it('typechecks', () => {
      const { out, schema } = renderModule(T_FORM_EMBED, 'picker-dialog');

      const diagnostics = typecheckRenderedFrontend({
        extraAmbient: TARGET_TYPES_AMBIENT,
        fileName: '/iam/picker-dialog/features/picker-dialog-form-embed.component.ts',
        schema,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });
});
