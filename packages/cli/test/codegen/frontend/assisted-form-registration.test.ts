/**
 * Frontend codegen — assisted-form registration in the generated form
 * (add-guided-action-prefill, design D6/D16; spec `frontend-module-generator`,
 * «`*-form.component.ts` contract»).
 *
 * A module that declares `hasAssistant: true` gets a form that registers with
 * the `AssistedFormService` registry; a module without the flag renders with
 * no reference to it (byte-identity of the flag-off form is pinned by the
 * baseline in `encrypted-field-form.test.ts`). The flag of one module never
 * reaches another (golden rule 1: the YAML declares, the framework never infers).
 * The embedded form (`*-form-embed.component.ts`) follows the same contract.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

// A select widget resolves its target schema from `blueprint/` under the cwd: reuse the shared fixtures.
const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');

const FEATURES_DIR = `${getTemplatesDir()}/frontend/module/__module_name__/features`;
const FORM_TEMPLATE = `${FEATURES_DIR}/__module_name__-form.component.ts.eta`;
const FORM_EMBED_TEMPLATE = `${FEATURES_DIR}/__module_name__-form-embed.component.ts.eta`;

function renderTemplate(template: string, schema: ModuleDefinitionSchema): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return render(template, buildTemplateData(schema));
  } finally {
    process.chdir(previous);
  }
}

function renderForm(schema: ModuleDefinitionSchema): string {
  return renderTemplate(FORM_TEMPLATE, schema);
}

function renderFormEmbed(schema: ModuleDefinitionSchema): string {
  return renderTemplate(FORM_EMBED_TEMPLATE, schema);
}

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const ASSISTED_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'ToolsAssistedSample',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { enumOptions: ['NORMAL', 'EXPRESS'], name: 'priority', nullable: false, type: 'enum' },
    { enumOptions: ['A', 'B'], name: 'tier', nullable: true, type: 'enum' },
    { name: 'isUrgent', nullable: false, type: 'boolean' },
    { hasAssistant: false, maxLength: 255, name: 'internalNote', nullable: true, type: 'varchar' },
    { maxLength: 255, name: 'accessPassword', nullable: true, type: 'password' },
    { maxLength: 255, name: 'apiToken', nullable: true, type: 'encrypted' },
    { name: 'quantity', nullable: true, type: 'int' },
    {
      name: 'ownerId',
      nullable: false,
      relationship: {
        aggregateName: 'CommonCountry',
        avoidConstraint: false,
        field: 'owner',
        modulePath: 'common/country',
        type: 'many-to-one',
      },
      type: 'id',
      widget: { type: 'select' } as Property['widget'],
    },
  ],
  boundedContextName: 'tools',
  hasAssistant: true,
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'assisted-sample',
  moduleNames: 'assisted-samples',
};

// Same module without the flag, and a child of the flagged module that does not declare it.
const UNFLAGGED_SCHEMA: ModuleDefinitionSchema = { ...ASSISTED_SCHEMA, hasAssistant: undefined };
const EXPLICIT_OFF_SCHEMA: ModuleDefinitionSchema = { ...ASSISTED_SCHEMA, hasAssistant: false };
const CHILD_SCHEMA: ModuleDefinitionSchema = {
  ...UNFLAGGED_SCHEMA,
  aggregateName: 'ToolsAssistedSampleLine',
  moduleName: 'assisted-sample-line',
  moduleNames: 'assisted-sample-lines',
};

interface Descriptor {
  isMasked: boolean;
  kind: string;
  labelKey: string;
  name: string;
  options?: Array<{ labelKey?: string; value: string }>;
}

/** The descriptors are an object-literal list in the template: evaluate them as the app would. */
function descriptorsOf(rendered: string): Descriptor[] {
  const start = rendered.indexOf('fields: [');
  expect(start, 'the registration declares `fields: [`').to.be.greaterThan(-1);
  let depth = 0;
  let end = -1;
  for (let i = rendered.indexOf('[', start); i < rendered.length; i++) {
    if (rendered[i] === '[') depth++;
    if (rendered[i] === ']' && --depth === 0) {
      end = i;
      break;
    }
  }

  return runInNewContext(`(${rendered.slice(rendered.indexOf('[', start), end + 1)})`) as Descriptor[];
}

/** The embed variant needs a parent FK: the first many-to-one, which the embed leaves out of its model. */
function withParentFk(schema: ModuleDefinitionSchema): ModuleDefinitionSchema {
  const [primaryKey, ...rest] = schema.aggregateProperties;
  const parentFk: Property = {
    name: 'parentId',
    nullable: false,
    relationship: {
      aggregateName: 'CommonCountry',
      avoidConstraint: false,
      field: 'parent',
      modulePath: 'common/country',
      type: 'many-to-one',
    },
    type: 'id',
    // A widget makes the FK renderable, so only the embed exclusion keeps it out of the descriptors.
    widget: { type: 'select' } as Property['widget'],
  };

  return {
    ...schema,
    aggregateProperties: [primaryKey, parentFk, ...rest],
    front: { embedSupport: true } as ModuleDefinitionSchema['front'],
  };
}

describe('frontend codegen — assisted-form registration (hasAssistant)', () => {
  const rendered = renderForm(ASSISTED_SCHEMA);
  const descriptors = descriptorsOf(rendered);
  const byName = Object.fromEntries(descriptors.map((d) => [d.name, d]));

  it('registers the form with mode as the signal and the form as its own signalForm', () => {
    expect(rendered).to.match(/AssistedFormService[^;]*from|import \{[^}]*AssistedFormService[^}]*\} from '@aurora'/s);
    expect(rendered).to.match(/inject\(AssistedFormService\)\.register\(\{/);
    expect(rendered).to.contain("formId: 'tools.assisted-sample'");
    // `this.mode` without the call: reading the required input at construction throws NG0950.
    expect(rendered).to.match(/mode: this\.mode,/);
    expect(rendered).to.match(/form: this\.signalForm,/);
  });

  it('registers from the constructor, not from a field that looks like the service', () => {
    expect(rendered).to.not.match(/\bassistedForm\s*=/);
    expect(rendered).to.match(/constructor\(\) \{\s*inject\(AssistedFormService\)\.register\(\{/);
  });

  it('registers after signalForm is declared', () => {
    expect(rendered.indexOf('readonly signalForm')).to.be.greaterThan(-1);
    expect(rendered.indexOf('readonly signalForm')).to.be.lessThan(rendered.indexOf('.register({'));
  });

  it('describes each emitted field with its kind and i18n label key', () => {
    expect(byName.name).to.include({ kind: 'text', labelKey: 'tools.assisted-sample.Name' });
    expect(byName.priority).to.include({ kind: 'enum', labelKey: 'tools.assisted-sample.Priority' });
    expect(byName.isUrgent).to.include({ kind: 'boolean', labelKey: 'tools.assisted-sample.IsUrgent' });
    expect(byName.quantity).to.include({ kind: 'other' });
    expect(byName.ownerId).to.include({ kind: 'relation' });
  });

  it('takes enum options from enumOptions, in order, with the enum key convention', () => {
    expect(byName.priority.options).to.deep.equal([
      { labelKey: 'tools.assisted-sample.Priority.NORMAL', value: 'NORMAL' },
      { labelKey: 'tools.assisted-sample.Priority.EXPRESS', value: 'EXPRESS' },
    ]);
  });

  it('gives a boolean the options true and false', () => {
    expect((byName.isUrgent.options ?? []).map((o) => o.value)).to.deep.equal(['true', 'false']);
  });

  it('marks password, encrypted and hasAssistant: false properties as masked, and nothing else', () => {
    const masked = descriptors.filter((d) => d.isMasked).map((d) => d.name);
    expect(masked).to.have.members(['internalNote', 'accessPassword', 'apiToken']);
  });

  it('omits fields the form does not render', () => {
    expect(byName.id).to.equal(undefined);
  });

  it('typechecks with zero diagnostics', () => {
    // The ambient stubs of the typecheck harness cover neither the password input nor a relation
    // select, so those properties are left out here; their descriptors are asserted above.
    const typecheckSchema: ModuleDefinitionSchema = {
      ...ASSISTED_SCHEMA,
      aggregateProperties: ASSISTED_SCHEMA.aggregateProperties.filter(
        (p) => p.type !== 'password' && p.type !== 'encrypted' && !p.relationship,
      ),
    };
    const source = renderForm(typecheckSchema);
    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/assisted-sample-form.component.ts',
      schema: {
        aggregateName: typecheckSchema.aggregateName,
        aggregateProperties: typecheckSchema.aggregateProperties,
        boundedContextName: typecheckSchema.boundedContextName,
        i18nStrategy: 'embedded',
        moduleName: typecheckSchema.moduleName,
      },
      source,
    });
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  describe('without the flag: no reference to the registry', () => {
    for (const [label, schema] of [
      ['a module with no hasAssistant', UNFLAGGED_SCHEMA],
      ['a module with hasAssistant: false', EXPLICIT_OFF_SCHEMA],
      ['a child module of a flagged module that does not declare it', CHILD_SCHEMA],
    ] as const) {
      it(`${label} generates a form with no reference to the registry`, () => {
        const out = renderForm(schema);
        expect(out).to.not.match(/AssistedForm|assistedForm/);
      });
    }
  });

  describe('the embedded form (*-form-embed)', () => {
    const rendered = renderFormEmbed(withParentFk(ASSISTED_SCHEMA));

    it('registers the embedded form with the same formId, mode signal and signalForm', () => {
      expect(rendered).to.match(/import \{[^}]*AssistedFormService[^}]*\} from '@aurora'/s);
      expect(rendered).to.match(/import \{[^}]*\binject\b[^}]*\} from '@angular\/core'/s);
      expect(rendered).to.match(/constructor\(\) \{\s*inject\(AssistedFormService\)\.register\(\{/);
      expect(rendered).to.contain("formId: 'tools.assisted-sample'");
      expect(rendered).to.match(/mode: this\.mode,/);
      expect(rendered).to.match(/form: this\.signalForm,/);
      expect(rendered.indexOf('readonly signalForm')).to.be.greaterThan(-1);
      expect(rendered.indexOf('readonly signalForm')).to.be.lessThan(rendered.indexOf('.register({'));
    });

    it('declares the same descriptors as the normal form, masked ones included', () => {
      expect(descriptorsOf(rendered)).to.deep.equal(descriptorsOf(renderForm(ASSISTED_SCHEMA)));
    });

    it('leaves the parent FK out of the descriptors, as it is out of the embedded model', () => {
      expect(descriptorsOf(rendered).map((d) => d.name)).to.not.include('parentId');
    });

    it('typechecks with zero diagnostics', () => {
      // Same exclusions as the normal form: the ambient stubs cover neither the password input nor a
      // relation select. The parent FK stays, because the embed needs it and never renders it.
      const typecheckSchema = withParentFk({
        ...ASSISTED_SCHEMA,
        aggregateProperties: ASSISTED_SCHEMA.aggregateProperties.filter(
          (p) => p.type !== 'password' && p.type !== 'encrypted' && !p.relationship,
        ),
      });
      const source = renderFormEmbed(typecheckSchema);
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/assisted-sample-form-embed.component.ts',
        schema: {
          aggregateName: typecheckSchema.aggregateName,
          aggregateProperties: typecheckSchema.aggregateProperties,
          boundedContextName: typecheckSchema.boundedContextName,
          i18nStrategy: 'embedded',
          moduleName: typecheckSchema.moduleName,
        },
        source,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    describe('without the flag: no reference to the registry', () => {
      for (const [label, schema] of [
        ['a module with no hasAssistant', UNFLAGGED_SCHEMA],
        ['a module with hasAssistant: false', EXPLICIT_OFF_SCHEMA],
        ['a child module of a flagged module that does not declare it', CHILD_SCHEMA],
      ] as const) {
        it(`${label} generates an embedded form with no reference to the registry`, () => {
          expect(renderFormEmbed(withParentFk(schema))).to.not.match(/AssistedForm|assistedForm/);
        });
      }
    });
  });
});
