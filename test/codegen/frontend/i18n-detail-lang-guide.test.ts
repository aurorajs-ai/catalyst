/**
 * Increment 2, point 2 of the i18n translations UI (design.md D2/D3): the
 * generated `<mod>-detail.component.ts` becomes lang-aware for i18n
 * aggregates.
 *
 * Contract:
 *   - Reads `:langId` directly off the route (present on BOTH
 *     `new/:id/:langId` and `edit/:id/:langId` per the increment-1
 *     code-writer routes) into a `translationLangIso6392` signal — this
 *     works independently of which resolver populated route DATA, so it's
 *     the right place to decide "are we editing a non-base translation".
 *   - `disableNotI18nFields` computed: true iff a langId is present AND it
 *     is NOT `environment.lang.base` — false for the base row (no langId)
 *     and false when the langId IS the base language (design.md D3
 *     scenario "editar en el idioma base deja todo editable").
 *   - The i18n `NewResolver` guide record (design.md D2) is registered under
 *     the route's `init` data key (same key EVERY `/new*` route already
 *     uses — see `code-writer.ts`'s route emission), so the constructor
 *     reads `route.snapshot.data['init']` for the guide, additively,
 *     without touching the existing `data['item']` read (which stays
 *     correct for the untouched `DetailResolver`/edit path).
 *
 * Both compile-check AND render-string per design.md D5.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';
import {
  formatDiagnostics,
  typecheckRenderedFrontend,
} from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_DETAIL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`;

function buildTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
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

const I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    {
      isI18n: true,
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
    },
  ],
  boundedContextName: 'iam',
  front: {},
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamPermission',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  front: {},
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'permission',
  moduleNames: 'permissions',
};

const FORM_STUB = `export declare class LabelFormComponent {}`;
const DETAIL_CONFIG_STUB = `export const LABEL_DETAIL_CONFIG = { fields: '' as string, objectKey: 'object' as string, queryObject: {} as unknown } as const;`;
const LIST_CONFIG_STUB = `export const LABEL_LIST_CONFIG = { fields: '' as string, paginationKey: 'objects' as string, queryPagination: {} as unknown } as const;`;

describe('frontend codegen — i18n-aware detail shell (increment 2, point 2)', () => {
  it('i18n module: reads :langId, computes disableNotI18nFields against environment.lang.base, consumes the init guide', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(I18N_SCHEMA));

    expect(out).to.include(
      "import { environment } from 'environments/environment';",
    );
    expect(out).to.include("this.route.snapshot.paramMap.get('langId')");
    expect(out).to.include('environment.lang.base');
    expect(out).to.include("this.route.snapshot.data['init']");
    // The pre-existing `edit` path (DetailResolver, unchanged) must still read 'item'.
    expect(out).to.include("this.route.snapshot.data['item']");
    // view-frame.eta forwards the computed to the dumb form leaf.
    expect(out).to.include('[disableNotI18nFields]="disableNotI18nFields()"');

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/label-detail.component.ts',
      schema: I18N_SCHEMA,
      siblingFiles: {
        '/data-access/label.detail-config.ts': DETAIL_CONFIG_STUB,
        '/data-access/label.list-config.ts': LIST_CONFIG_STUB,
        '/features/label-form.component.ts': FORM_STUB,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('non-i18n module: no langId/environment awareness (no-regression)', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(PLAIN_SCHEMA));

    expect(out).to.not.include('translationLangIso6392');
    expect(out).to.not.include('environment.lang.base');
    expect(out).to.not.include("data['init']");
    expect(out).to.not.include('disableNotI18nFields');

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/permission-detail.component.ts',
      schema: PLAIN_SCHEMA,
      siblingFiles: {
        '/data-access/permission.detail-config.ts':
          DETAIL_CONFIG_STUB.replaceAll('LABEL', 'PERMISSION'),
        '/data-access/permission.list-config.ts': LIST_CONFIG_STUB.replaceAll(
          'LABEL',
          'PERMISSION',
        ),
        '/features/permission-form.component.ts': `export declare class PermissionFormComponent {}`,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  describe('i18n-aware save Content-Language header', () => {
    /* The backend create/update services resolve the WRITE locale solely from
       the Content-Language header ("The Content-Language header is required to
       create a <Aggregate> translation" when absent) — verified live against
       common/country. The generated onSave must therefore always send it for
       i18n aggregates: base row -> environment.lang.base, translation edit ->
       the route's :langId. */
    it('i18n module: onSave forwards Content-Language (base fallback to environment.lang.base)', () => {
      const out = render(TEMPLATE_DETAIL, buildTemplateData(I18N_SCHEMA));

      expect(out).to.include(
        'const contentLanguage = this.translationLangIso6392() ?? environment.lang.base;',
      );
      expect(out).to.include(
        "await this.shell.save(value, this.mode(), { 'Content-Language': contentLanguage });",
      );
      expect(out).to.not.include('await this.shell.save(value, this.mode());');
    });

    it('non-i18n module: onSave stays header-less (no-regression)', () => {
      const out = render(TEMPLATE_DETAIL, buildTemplateData(PLAIN_SCHEMA));

      expect(out).to.include('await this.shell.save(value, this.mode());');
      expect(out).to.not.include('Content-Language');
    });
  });
});
