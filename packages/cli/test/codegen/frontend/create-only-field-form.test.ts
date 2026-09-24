/**
 * TDD guard — a `createOnly: true` property is rendered and validated
 * normally in the generated form (control, model entry, validators, layout),
 * but the SAME emitted component disables it in `edit` mode via the form
 * library's `disabled()` primitive and omits its key from the `save` payload
 * in `edit` mode (add-create-only-property-semantics).
 *
 * Fixture: `__fixtures__/cliter/iam/create-only-widget.aurora.yaml` — `code`
 * (varchar, non-nullable, createOnly), plus a plain `name` control and a
 * many-to-one FK (required by the form-embed template, SPEC-15).
 *
 * T-188 (fix-create-only-disabled-required-input-read): the `disabled()`
 * `when` guards on a plain `createOnlyEditTransport` signal, NOT a direct
 * `mode()`/`transportMode()` read. The detail shell's Save button reads
 * `form.signalForm().invalid()` before `<au-<mod>-form>`'s own inputs are
 * bound (the button precedes the form tag in view-frame.eta/dialog-frame.eta),
 * which forces this predicate to run before the required `mode` input has a
 * value — reading it there throws NG0950 (`custom-field-definition`
 * reproduction, T-187). An `effect()` syncs the plain signal from
 * `(transportMode() ?? mode()) === 'edit'` — the EXACT prior condition,
 * unchanged — but an effect's first run is always deferred past Angular's
 * input-binding pass (never synchronous during construction, unlike a
 * `computed()`/`linkedSignal()` read), so by the time it fires the inputs
 * are safe to read; `submit()` still reads `transportMode() ?? mode()`
 * directly and unchanged, since that only runs on user submit, long after
 * every input is bound. (A first cut of this fix guarded on `this.initial()
 * !== null` instead — refuted by judgment-day review: for an `i18nStrategy:
 * 'table'` aggregate with a separate createOnly field, the `/new/:id/:langId`
 * translation-guide route loads an existing row into `initial()` while the
 * transport genuinely stays 'new' — `initial() !== null` doesn't hold for
 * every schema shape the way `transportMode ?? mode` does; the effect-synced
 * signal keeps the exact original condition instead of approximating it.)
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    // `isEmbeddedI18n` (i18n-embedded.ts) defaults an unset strategy to
    // 'embedded' — every prior fixture here was either non-i18n or
    // conceptually embedded, so this never needed forwarding until the
    // table-strategy fixture below (i18n-embedded-form-locale-slice.test.ts
    // forwards it the same way).
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';
const TEMPLATE_FORM_EMBED =
  'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';

// Every fixture here carries a many-to-one FK to `iam/permission`
// (`permissionId`), rendered as `permissionOptions: input<IamPermission[]>([])`
// — `buildAuroraTypesAmbient` only declares the OWN aggregate's interface (see
// its doc comment), so the FK target's type must be supplied via
// `extraAmbient`, same pattern as `i18n-relational-coverage.test.ts`.
const PERMISSION_TYPE_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export interface IamPermission {
    id: string;
    code: string;
    name: string;
  }
}
`;

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — createOnly property locked in edit mode (add-create-only-property-semantics)', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('renders the control and declares it in the model type and initializer', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.match(/\bcode\s*:\s*string/);
        expect(out).to.include('init?.code');
      });
    });

    it('carries the required validator for the non-nullable createOnly property', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('required(path.code)');
      });
    });

    it('renders the visual required marker and aria-required on the createOnly control', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // Split on every field's opening tag so the block under test is the
        // ONE belonging to `code` — the fixture's other required field
        // (`name`) also carries the same marker, so a naive substring/regex
        // match against the whole output would pass even if `code` itself
        // lacked it.
        const codeFieldBlock = out.split('<hlm-field').find((block) => block.includes('id="code"'));
        expect(codeFieldBlock, 'the code field block must be present').to.exist;
        expect(codeFieldBlock).to.include('aria-required="true"');
        expect(codeFieldBlock).to.match(/text-xs">\*<\/span>/);
      });
    });

    it('emits disabled() on the createOnly path, guarded on a plain signal (never the required mode input directly)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          "disabled(path.code, { when: () => this.createOnlyEditTransport() });",
        );
        // The signal itself IS synced from the exact original condition —
        // just deferred behind effect(), never read directly inside `when`.
        expect(out).to.match(
          /createOnlyEditTransport\.set\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit'\)/,
        );
        expect(out).to.not.match(
          /disabled\(path\.code, \{ when: \(\) => \(this\.transportMode\(\) \?\? this\.mode\(\)\)/,
        );
      });
    });

    it('imports disabled from @angular/forms/signals even without i18n', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.match(/import\s*\{[^}]*\bdisabled\b[^}]*\}\s*from\s*'@angular\/forms\/signals'/);
      });
    });

    it('imports signal and effect from @angular/core for the deferred createOnly guard', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.match(/import\s*\{[^}]*\bsignal\b[^}]*\}\s*from\s*'@angular\/core'/);
        expect(out).to.match(/import\s*\{[^}]*\beffect\b[^}]*\}\s*from\s*'@angular\/core'/);
      });
    });

    it('omits the createOnly key from the save payload in edit mode, keeps it in new mode, and never nulls it', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The emitted submit() destructures `code` out of the model and
        // conditions its re-inclusion on the transport mode (falling back
        // to the route mode) — never sets it to null/undefined explicitly.
        // Scoped to the payload branch itself (not a substring already
        // proven elsewhere by the disabled() assertion above), so deleting
        // this branch would fail the test even if disabled() still matched.
        expect(out).to.match(/const \{ code, \.\.\.\w+ \} = this\.model\(\);/);
        expect(out).to.match(
          /this\.save\.emit\(\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' \? \w+ : this\.model\(\)\)/,
        );

        const diagnostics = typecheckRenderedFrontend({
          extraAmbient: PERMISSION_TYPE_AMBIENT,
          fileName: '/features/create-only-widget-form.component.ts',
          schema,
          source: out,
        });
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta (SPEC-15)', () => {
    it('applies the same disabling and payload exclusion as the standalone form', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-widget');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.include(
          "disabled(path.code, { when: () => this.createOnlyEditTransport() });",
        );
        expect(out).to.match(/const \{ code, \.\.\.\w+ \} = this\.model\(\);/);
        expect(out).to.match(
          /\.\.\.\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' \? \w+ : this\.model\(\)\),/,
        );

        const diagnostics = typecheckRenderedFrontend({
          extraAmbient: PERMISSION_TYPE_AMBIENT,
          fileName: '/features/create-only-widget-form-embed.component.ts',
          schema,
          source: out,
        });
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    });
  });

  describe('__module_name__-form-embed.component.ts.eta — a createOnly MANY-TO-ONE FK', () => {
    // Fixture: `iam/create-only-fk-widget` — `front.embedSupport: true` +
    // `front.detailMode: dialog`, its ONLY relationship is the FK
    // (`permissionId`) itself declaring `createOnly: true`. The FK is
    // excluded from the embedded form model (SPEC-15) and injected via
    // `this.parentValue()` in every emitted branch — it must NOT be
    // unconditionally injected on an update transport once it is createOnly.
    it('omits the FK key from the save payload on an update transport, keeps it on a create transport', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-fk-widget');
        const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(schema));

        expect(out).to.include(
          "...((this.transportMode() ?? this.mode()) === 'edit' ? {} : { permissionId: this.parentValue() })",
        );
        // The unconditional shape this fixture would render if `embedFkIsCreateOnly`
        // were computed wrong — a bare `, permissionId: this.parentValue() }` closing
        // the payload object directly, never gated on transport mode. Pinned on the
        // actual un-gated branch (no createOnly/embedded-i18n fields, so the template
        // falls to the single-line `{ ...this.model(), <fk>: this.parentValue() }`
        // shape) rather than a trailing-comma shape this fixture can never reach.
        expect(out).to.not.match(/,\s*permissionId:\s*this\.parentValue\(\)\s*\}/);

        const diagnostics = typecheckRenderedFrontend({
          extraAmbient: PERMISSION_TYPE_AMBIENT,
          fileName: '/features/create-only-fk-widget-form-embed.component.ts',
          schema,
          source: out,
        });
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    });
  });

  describe('embedded-i18n aggregate with a SEPARATE createOnly property — transport mode diverges from route mode', () => {
    // Fixture: `iam/create-only-embedded-i18n` — embedded `isI18n` field
    // (`name`) plus an unrelated non-i18n `createOnly` field (`code`).
    // Creating the FIRST translation of an existing row travels as an
    // UPDATE even though the route mode is 'new' (see
    // __module_name__-detail.component.ts.eta's `effectiveMode` and
    // view-frame.eta's `[transportMode]` binding) — the form must gate the
    // createOnly omission on that transport signal, never on the route
    // mode alone, or the update mutation receives a key its input no
    // longer declares.
    it('declares an optional transportMode input distinct from the required route mode', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-embedded-i18n');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include("readonly mode = input.required<'new' | 'edit'>();");
        expect(out).to.include("readonly transportMode = input<'new' | 'edit'>();");
      });
    });

    it('gates disabled() on the effect-synced signal, while the payload omission still falls back through transportMode to mode()', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-embedded-i18n');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // disabled()'s `when` runs before Angular guarantees `mode`/
        // `transportMode` are bound (T-188) — it reads the plain,
        // effect-synced signal instead of touching those inputs directly.
        // `submit()` below is unaffected: it only runs on user submit, long
        // after every input is bound.
        expect(out).to.include(
          "disabled(path.code, { when: () => this.createOnlyEditTransport() });",
        );
        expect(out).to.match(
          /createOnlyEditTransport\.set\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit'\)/,
        );
        // The createOnly field is also NOT i18n itself, so its omission is
        // decided on the `hasEmbeddedI18nFields && hasCreateOnlyFields` branch
        // (destructured off `rest`, not `this.model()` directly) — pin that
        // branch specifically, since the embedded-i18n branch of submit()
        // differs textually from the plain-aggregate branch asserted above.
        expect(out).to.match(
          /\.\.\.\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' \? createOnlyRest : rest\),/,
        );

        const diagnostics = typecheckRenderedFrontend({
          fileName: '/features/create-only-embedded-i18n-form.component.ts',
          schema,
          source: out,
        });
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    });
  });

  describe('an isI18n TABLE-strategy aggregate with a SEPARATE createOnly property — no transportMode divergence, unlike embedded', () => {
    // Fixture: `iam/create-only-table-i18n` — `i18nStrategy: table`, an
    // isI18n `name` plus an unrelated non-i18n `createOnly` field (`code`).
    // Regression guard for a gap judgment-day found in this fix's first cut:
    // that cut guarded disabled() on `this.initial() !== null` as a proxy
    // for "editing an existing row" — WRONG here, because the table
    // strategy's OWN `/new/:id/:langId` translation-guide route
    // (`__module_name__-detail.component.ts.eta`, gated on plain `it.isI18n`,
    // not `isEmbeddedI18n`) loads an existing row into `shell.initial()` to
    // seed default values while the transport stays a genuine 'new' create —
    // `initial() !== null` would have disabled `code` even though the user
    // is allowed to set it. The effect-synced signal below reads the EXACT
    // original `(transportMode() ?? mode())` condition instead of
    // approximating it, so it is correct for every i18n strategy uniformly:
    // `transportMode` is declared on the form unconditionally but is only
    // ever BOUND by the shell for the embedded strategy (view-frame.eta's
    // `ccIsEmbeddedI18n` gate) — for table strategy it stays its own safe
    // `undefined` default, so `transportMode() ?? mode()` here resolves to
    // the real route `mode()`, unaffected by `initial()`.
    it('gates disabled() on the SAME effect-synced signal as the embedded case, never on initial()', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'create-only-table-i18n');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include(
          "disabled(path.code, { when: () => this.createOnlyEditTransport() });",
        );
        expect(out).to.match(
          /createOnlyEditTransport\.set\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit'\)/,
        );
        expect(out).to.not.include('this.initial() !== null');

        const diagnostics = typecheckRenderedFrontend({
          fileName: '/features/create-only-table-i18n-form.component.ts',
          schema,
          source: out,
        });
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    });
  });

  // A previous "disabled import gate" regression guard lived here, exercised
  // through a fixture (`iam/create-only-one-to-many`) that declared
  // `createOnly: true` on a one-to-many relationship property.
  // add-create-only-property-semantics closes that exact shape at
  // the SOURCE instead: `schema-loader.ts`'s `validateAndNormalizePropertyFlags`
  // now refuses `createOnly` on any property whose `type` is `"relationship"`
  // (many-to-many, or a one-to-many/one-to-one navigation property) at load
  // time — see `schema-loader.test.ts`, "fails to load when a MANY-TO-MANY
  // relationship property declares createOnly". A many-to-one FK (`type:
  // "id"` with a `relationship` block) is NOT covered by that rejection and
  // remains a valid use of the flag — see that same file's many-to-one
  // sibling test. The YAML this test rendered (a one-to-many navigation
  // property) can no longer be loaded at all, so the regression it guarded
  // against is now structurally unreachable through the documented
  // authoring path; the fixture was removed along with it.

  describe('an aggregate without a createOnly property is emitted unchanged', () => {
    it('the plain-widget fixture keeps the unconditional save.emit(this.model())', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'readonly-widget');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        expect(out).to.include('this.save.emit(this.model() as unknown as');
        expect(out).to.not.include('disabled(path.name');
      });
    });
  });
});
