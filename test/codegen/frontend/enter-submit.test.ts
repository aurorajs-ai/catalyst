/**
 * Enter-to-submit wiring on generated forms.
 *
 * Browsers only fire implicit submission (Enter inside a text control) when
 * the <form> has an associated submit button. The generated shells place the
 * Save button OUTSIDE the <form> (toolbar / dialog footer), so with
 * `type="button"` + `(click)="form.submit()"` Enter did nothing.
 *
 * Contract under test:
 *   - form-body.eta emits `<form id="<mod>-form" novalidate
 *     (submit)="$event.preventDefault(); submit()">` in BOTH branches
 *     (plain and tabbed). `novalidate` mirrors Signal Forms' own FormRoot
 *     host attribute: the FormField directive syncs `required`/`minLength`
 *     to the native controls, and without it the browser's constraint
 *     validation would swallow the submit event before Angular sees it.
 *   - The Save buttons in view-frame.eta / view-frame-tabbed.eta /
 *     dialog-frame.eta become `type="submit"` associated to the form via
 *     the HTML `form` attribute (valid across DOM boundaries), replacing
 *     `(click)="form.submit()"` — a single dispatch path, and Enter
 *     respects the button's [disabled] gate (invalid / pristine / loading),
 *     which is asserted to live on the SAME button.
 *   - Both sides of the id pairing resolve through `getFormHtmlId`
 *     (src/generator/domain/form-id.ts); the embed variant suffixes the id
 *     (`<mod>-form-embed`) so standalone and embed forms can never collide.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_FORM = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`;
const TEMPLATE_FORM_EMBED = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`;
const TEMPLATE_DETAIL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`;
const TEMPLATE_LIST = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`;

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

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

/** The opening `<form ...>` tag of the rendered output (asserts exactly one). */
function formOpeningTag(out: string): string {
  const tags = out.match(/<form\b[^>]*>/g) ?? [];
  expect(tags, 'expected exactly one <form> opening tag').to.have.lengthOf(1);
  return tags[0] ?? '';
}

/** All `<button ...>` opening tags carrying type="submit". */
function submitButtonTags(out: string): string[] {
  return (out.match(/<button\b[^>]*>/gs) ?? []).filter((tag) => tag.includes('type="submit"'));
}

/**
 * Asserts the single submit button of `out` is fully wired: associated to
 * `formId` via the HTML form attribute AND carrying the [disabled] gate on
 * the SAME tag (Enter respects disabled only if the gate lives on the
 * associated button itself).
 */
function expectWiredSubmitButton(out: string, formId: string): void {
  const buttons = submitButtonTags(out);
  expect(buttons, 'expected exactly one type="submit" button').to.have.lengthOf(1);
  expect(buttons[0]).to.include(`form="${formId}"`);
  expect(buttons[0]).to.include('[disabled]=');
  expect(out).to.not.include('(click)="form.submit()"');
}

/**
 * Two varchar fields — multiple text controls is exactly the case where the
 * browser blocks implicit submission without an associated submit button.
 */
const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamPermission',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { maxLength: 64, name: 'code', nullable: true, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'permission',
  moduleNames: 'permissions',
};

const TABBED_SCHEMA: ModuleDefinitionSchema = {
  ...PLAIN_SCHEMA,
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
      widget: { tab: 'general', type: 'input' } as never,
    },
    {
      maxLength: 64,
      name: 'code',
      nullable: true,
      type: 'varchar',
      widget: { tab: 'extra', type: 'input' } as never,
    },
  ],
};

const PARENT_FK_PROPERTY = {
  name: 'parentId',
  nullable: false,
  relationship: {
    aggregateName: 'IamRole',
    field: 'parent',
    modulePath: 'iam/role',
    type: 'many-to-one',
  },
  type: 'id',
} as never;

describe('frontend codegen — Enter submits generated forms', () => {
  describe('form-body.eta — the <form> element', () => {
    it('plain form: the <form> tag itself carries id, novalidate and a preventDefault (submit) handler', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(PLAIN_SCHEMA));

      const formTag = formOpeningTag(out);
      expect(formTag).to.include('id="permission-form"');
      expect(formTag).to.include('novalidate');
      expect(formTag).to.include('(submit)="$event.preventDefault(); submit()"');

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/permission-form.component.ts',
        schema: PLAIN_SCHEMA,
        source: out,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('tabbed form: the tabbed <form> tag carries the same id/novalidate/(submit) wiring and typechecks', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(TABBED_SCHEMA));

      expect(out).to.include('hlmTabs');
      const formTag = formOpeningTag(out);
      expect(formTag).to.include('id="permission-form"');
      expect(formTag).to.include('novalidate');
      expect(formTag).to.include('(submit)="$event.preventDefault(); submit()"');

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/permission-form.component.ts',
        schema: TABBED_SCHEMA,
        source: out,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('view-frame.eta / view-frame-tabbed.eta — detail toolbar Save button', () => {
    it('view frame: the single type="submit" button carries form attribute AND [disabled] gate', () => {
      const out = render(TEMPLATE_DETAIL, buildTemplateData(PLAIN_SCHEMA));

      expectWiredSubmitButton(out, 'permission-form');
    });

    it('tabbed view frame: the tabbed partial (not the plain one) renders the same wired button', () => {
      const out = render(TEMPLATE_DETAIL, buildTemplateData(TABBED_SCHEMA));

      // Marker distinguishing view-frame-tabbed.eta output from view-frame.eta:
      // only the tabbed frame emits the "<!-- Tabbed -->" section comment.
      expect(out).to.include('<!-- Tabbed -->');
      expectWiredSubmitButton(out, 'permission-form');
    });
  });

  describe('dialog-frame.eta — dialog footer Save button', () => {
    const dialogSchema: ModuleDefinitionSchema = {
      ...PLAIN_SCHEMA,
      front: { detailMode: 'dialog' } as ModuleDefinitionSchema['front'],
    };

    it('standalone dialog rendered through the LIST template: wired submit button, no (click) dispatch', () => {
      // The real inclusion path for dialog-mode modules is
      // __module_name__-list.component.ts.eta -> include dialog-frame.eta.
      const out = withFixturesCwd(() => render(TEMPLATE_LIST, buildTemplateData(dialogSchema)));

      expectWiredSubmitButton(out, 'permission-form');
    });

    it('embed-capable dialog: each branch pairs its own form id, both gated, no (click) dispatch', () => {
      const embedDialogSchema: ModuleDefinitionSchema = {
        ...PLAIN_SCHEMA,
        aggregateProperties: [...PLAIN_SCHEMA.aggregateProperties, PARENT_FK_PROPERTY],
        front: { detailMode: 'dialog', embedSupport: true } as ModuleDefinitionSchema['front'],
      };
      const out = withFixturesCwd(() =>
        render('partials/form/dialog-frame.eta', buildTemplateData(embedDialogSchema)),
      );

      // Both @if branches coexist in the emitted template source: one submit
      // button per branch, each associated to its branch's form id and gated.
      const buttons = submitButtonTags(out);
      expect(buttons, 'expected one submit button per dialog branch').to.have.lengthOf(2);
      const embedButton = buttons.find((tag) => tag.includes('form="permission-form-embed"'));
      const standaloneButton = buttons.find((tag) => tag.includes('form="permission-form"') && !tag.includes('-embed'));
      expect(embedButton, 'embed branch button').to.not.be.undefined;
      expect(standaloneButton, 'standalone branch button').to.not.be.undefined;
      expect(embedButton).to.include('[disabled]=');
      expect(standaloneButton).to.include('[disabled]=');
      expect(out).to.not.include('(click)="form.submit()"');
    });
  });

  describe('form-embed — suffixed form id', () => {
    it('the embed form element id ends in -form-embed, same wiring, and typechecks', () => {
      const embedSchema: ModuleDefinitionSchema = {
        ...PLAIN_SCHEMA,
        aggregateProperties: [...PLAIN_SCHEMA.aggregateProperties, PARENT_FK_PROPERTY],
        front: { embedSupport: true } as ModuleDefinitionSchema['front'],
      };
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(embedSchema));

      const formTag = formOpeningTag(out);
      expect(formTag).to.include('id="permission-form-embed"');
      expect(formTag).to.include('novalidate');
      expect(formTag).to.include('(submit)="$event.preventDefault(); submit()"');

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/permission-form-embed.component.ts',
        schema: embedSchema,
        source: out,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });
});
