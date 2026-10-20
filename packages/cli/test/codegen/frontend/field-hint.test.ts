/**
 * `widget.hint` — an info trigger beside the field label.
 *
 * Renders the real form templates over fixtures that declare hints
 * (`iam/field-hint`, `iam/field-hint-dialog`, `iam/field-hint-hidden`) and
 * checks the label row, the translation-key-only markup, the import gating
 * and that the emitted component still parses. The no-hint case is pinned by
 * the existing goldens and baselines, which must stay unedited.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';
const TEMPLATE_FORM_EMBED =
  'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';

const ROW = '<div class="flex items-center gap-1">';

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

function renderForm(template: string, moduleName: string): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return render(template, buildTemplateData(loadSchema('iam', moduleName)));
  } finally {
    process.chdir(previous);
  }
}

/** The label row that holds `<ng-template #<field>Help>`, from its opening div to the first closing div. */
function rowOf(out: string, field: string): string {
  const templateAt = out.indexOf(`<ng-template #${field}Help>`);
  expect(templateAt, `<ng-template #${field}Help> must be rendered`).to.be.greaterThan(-1);
  const start = out.lastIndexOf(ROW, templateAt);
  expect(start, `the row of ${field} must open before its template`).to.be.greaterThan(-1);
  return out.slice(start, out.indexOf('</div>', templateAt) + '</div>'.length);
}

function labelOf(row: string): string {
  return row.slice(row.indexOf('<label'), row.indexOf('</label>') + '</label>'.length);
}

function getSyntaxErrors(source: string): ts.Diagnostic[] {
  const { diagnostics } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: 'form.component.ts',
    reportDiagnostics: true,
  });
  return diagnostics ?? [];
}

describe('frontend codegen — widget.hint info trigger', () => {
  let out = '';

  before(() => {
    out = renderForm(TEMPLATE_FORM, 'field-hint');
  });

  describe('varchar with text and example', () => {
    let row = '';

    before(() => {
      row = rowOf(out, 'service');
    });

    it('keeps the label unchanged inside the row, before the template and the trigger', () => {
      const label = labelOf(row);
      expect(label).to.include("{{ t('iam.field-hint.Service') }}");
      expect(label).to.include('class="text-muted-foreground/70 align-top text-xs">*</span>');
      expect(row.indexOf('<label')).to.be.lessThan(row.indexOf('<ng-template #serviceHelp>'));
      expect(row.indexOf('<ng-template #serviceHelp>')).to.be.lessThan(row.indexOf('<span tabindex="0"'));
    });

    it('holds the hint and the example line in the template, by translation key', () => {
      const template = row.slice(
        row.indexOf('<ng-template #serviceHelp>'),
        row.indexOf('</ng-template>'),
      );
      expect(template).to.include("t('iam.field-hint.ServiceHint')");
      expect(template).to.include('<span class="block">');
      expect(template).to.include("t('iam.field-hint.Example')");
      expect(template).to.include("t('iam.field-hint.ServiceExample')");
    });

    it('emits a focusable trigger with aria-label, tooltip binding and the info icon', () => {
      const trigger = row.slice(row.indexOf('<span tabindex="0"'));
      expect(trigger).to.include('role="button"');
      expect(trigger).to.include('class="text-muted-foreground inline-flex cursor-help"');
      expect(trigger).to.include(`[attr.aria-label]="t('iam.field-hint.ServiceHint')"`);
      expect(trigger).to.include('[hlmTooltip]="serviceHelp"');
      expect(trigger).to.include(
        '<ng-icon name="lucideInfo" class="text-[length:--spacing(3.5)]" />',
      );
    });

    it('never writes the YAML texts into the component', () => {
      expect(out).to.not.include('SAP OData service.');
      expect(out).to.not.include('API_BUSINESS_PARTNER');
      expect(out).to.not.include('Records per request.');
    });
  });

  it('omits the example line for a text-only hint', () => {
    const row = rowOf(out, 'pageSize');
    expect(row).to.include("t('iam.field-hint.PageSizeHint')");
    expect(row).to.not.include('<span class="block">');
    expect(row).to.not.include('PageSizeExample');
  });

  describe('boolean', () => {
    let row = '';

    before(() => {
      row = rowOf(out, 'isActive');
    });

    it('keeps the switch inside the label', () => {
      const label = labelOf(row);
      expect(label).to.include('<hlm-switch');
      expect(label).to.include('inputId="isActive"');
      expect(label).to.include("{{ t('iam.field-hint.IsActive') }}");
    });

    it('places the trigger outside the label, as its sibling inside the row', () => {
      const label = labelOf(row);
      expect(label).to.not.include('hlmTooltip');
      expect(label).to.not.include('<ng-template');
      expect(row.indexOf('</label>')).to.be.lessThan(row.indexOf('<ng-template #isActiveHelp>'));
      expect(row.indexOf('<ng-template #isActiveHelp>')).to.be.lessThan(
        row.indexOf('[hlmTooltip]="isActiveHelp"'),
      );
    });
  });

  it('renders every row without stray blank lines', () => {
    for (const field of ['service', 'pageSize', 'isActive', 'apiToken', 'permissionId']) {
      expect(rowOf(out, field), field).to.not.match(/\n[ \t]*\n/);
    }
  });

  it('renders the row for a select relationship before the control', () => {
    const row = rowOf(out, 'permissionId');
    expect(row).to.include("t('iam.field-hint.PermissionIdHint')");
    expect(row).to.include('[hlmTooltip]="permissionIdHelp"');
    const fieldAt = out.lastIndexOf('<hlm-field', out.indexOf(row));
    expect(out.slice(fieldAt, out.indexOf(row))).to.not.include('<hlm-select');
    expect(out.indexOf('<hlm-select', out.indexOf(row))).to.be.greaterThan(out.indexOf(row));
  });

  it('renders the row for a search-select relationship', () => {
    const row = rowOf(out, 'roleId');
    expect(row).to.include("t('iam.field-hint.RoleIdHint')");
  });

  it('keys the hint of a many-to-many field by its <Singular>Ids form control', () => {
    const row = rowOf(out, 'tagIds');
    expect(row).to.include("t('iam.field-hint.TagIdsHint')");
    expect(row).to.not.include('TagsHint');
  });

  it('keeps the mode-dependent asterisk of a non-nullable encrypted field', () => {
    const label = labelOf(rowOf(out, 'apiToken'));
    expect(label).to.include("@if ((transportMode() ?? mode()) !== 'edit') {<span aria-hidden=\"true\"");
  });

  it('renders the row for date and enum fields', () => {
    expect(rowOf(out, 'startDate')).to.include("t('iam.field-hint.StartDateExample')");
    expect(rowOf(out, 'status')).to.include("t('iam.field-hint.StatusHint')");
  });

  it('emits the bare label for a property with description and example but no widget.hint', () => {
    expect(out).to.include("{{ t('iam.field-hint.Notes') }}");
    expect(out).to.not.include('notesHelp');
    expect(out).to.not.include('NotesHint');
    // One row per hinted field of the fixture: service, pageSize, isActive,
    // apiToken, startDate, status, permissionId, roleId, tags.
    expect(out.split(ROW)).to.have.lengthOf(10);
  });

  it('renders the same row in the embedded (dialog) form', () => {
    const embed = renderForm(TEMPLATE_FORM_EMBED, 'field-hint-dialog');
    expect(rowOf(embed, 'service')).to.include("t('iam.field-hint-dialog.ServiceExample')");
    expect(labelOf(rowOf(embed, 'isActive'))).to.include('<hlm-switch');
  });

  it('emits components that parse without diagnostics', () => {
    expect(getSyntaxErrors(out).map((d) => d.messageText)).to.deep.equal([]);
    const embed = renderForm(TEMPLATE_FORM_EMBED, 'field-hint-dialog');
    expect(getSyntaxErrors(embed).map((d) => d.messageText)).to.deep.equal([]);
  });

  describe('tooltip imports', () => {
    const cases = [
      { module: 'field-hint', name: 'form', template: TEMPLATE_FORM },
      { module: 'field-hint-dialog', name: 'form-embed', template: TEMPLATE_FORM_EMBED },
    ];

    for (const { module, name, template } of cases) {
      it(`${name}: a rendered hint imports and wires the tooltip pieces`, () => {
        const rendered = renderForm(template, module);
        expect(rendered).to.match(/import \{ HlmTooltipImports \} from '@spartan-ng\/helm\/tooltip'/);
        expect(rendered).to.match(/import \{[^}]*\bNgIcon\b[^}]*\bprovideIcons\b[^}]*\} from '@ng-icons\/core'/);
        expect(rendered).to.match(/import \{ lucideInfo \} from '@ng-icons\/lucide'/);
        const componentImports = rendered.match(/@Component\(\{[\s\S]*?imports:\s*\[([\s\S]*?)\]/)![1];
        expect(componentImports).to.match(/\bHlmTooltipImports\b/);
        expect(componentImports).to.match(/\bNgIcon\b/);
        expect(rendered).to.include(
          "providers: [provideTranslocoScope('iam'), provideIcons({ lucideInfo })],",
        );
      });

      it(`${name}: a hint only on an isDetailHidden property imports nothing`, () => {
        const rendered = renderForm(template, 'field-hint-hidden');
        expect(rendered).to.not.include('HlmTooltipImports');
        expect(rendered).to.not.include('NgIcon');
        expect(rendered).to.not.include('provideIcons');
        expect(rendered).to.not.include('lucideInfo');
        expect(rendered).to.include("providers: [provideTranslocoScope('iam')],");
      });
    }
  });
});
