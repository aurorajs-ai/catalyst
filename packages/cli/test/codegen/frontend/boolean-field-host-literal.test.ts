/**
 * TDD guard — Defect A (`harden-generator-emission-contract`, tasks.md §2).
 *
 * `partials/fields/boolean-field.eta` renders an HTML comment carrying two
 * literal backticks (`` `for` ``) INSIDE the host `template: \`...\`` JS
 * template literal of the emitted `*-form.component.ts`. The first backtick
 * closes that literal early, so the emitted file is a `SyntaxError` and the
 * generation aborts mid-emission — every file queued after the crash point is
 * silently never written (this bit the same working session twice on
 * 2026-09-02, `o-auth/access-token` and `o-auth/refresh-token`).
 *
 * The assertion is deliberately "the output PARSES", not "the output has no
 * backtick": a template emitting `${` instead of a bare backtick would still
 * terminate/corrupt the host literal and a character-counting assertion would
 * miss it. Parsing catches the whole class (design.md D7).
 *
 * Fixtures:
 *   - `blueprint/o-auth/refresh-token.module.yaml` — declares `isRevoked: boolean`.
 *   - `blueprint/iam/readonly-widget.module.yaml` — no boolean property at all
 *     (complementary case: guards against a vacuous "always parses" test).
 *
 * Run: pnpm exec mocha --forbid-only "test/codegen/frontend/boolean-field-host-literal.test.ts"
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';
import { generateModuleFiles } from '../../../src/generator/handlers/front.handler.js';
import { toKebabCase } from '../../../src/generator/utils/string-utils.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

/** Mirror of the runtime `templateData` bag in `handler-utils.ts::buildOptions`. */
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

const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

/**
 * Syntax-only parse of the rendered `.ts` source — deliberately
 * `ts.transpileModule` (syntactic diagnostics only), NOT a full
 * `ts.Program`/type-check: this guard cares whether the host `template:`
 * literal survives, not whether the fixture's ambient types resolve.
 */
function getSyntaxErrors(source: string): ts.Diagnostic[] {
  const { diagnostics } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: 'form.component.ts',
    reportDiagnostics: true,
  });
  return diagnostics ?? [];
}

function buildFileEmissionCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    packageOwnedBoundedContexts: new Map(),
    schema,
    scope: 'front',
  };
}

function makeFileEmissionResult(): GenerationResult {
  return { declaredSurfaceObligations: [], ignoredFiles: [], lockFiles: [], originFiles: [], patchedFiles: [] };
}

describe('frontend codegen — boolean-field partial does not terminate the host template literal (Defect A)', () => {
  it('renders a parseable *-form.component.ts for a schema with a boolean property, with the boolean widget actually present', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('o-auth', 'refresh-token');
      const out = render(TEMPLATE_FORM, buildTemplateData(schema));

      const errors = getSyntaxErrors(out);
      expect(
        errors,
        `expected no syntax errors, got:\n${errors.map((e) => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('\n')}`,
      ).to.have.lengthOf(0);

      // Judgment Day round 1 (confirmed warning): "parses cleanly" alone
      // would also pass if the generator silently DROPPED the boolean field
      // instead of rendering it correctly — a different bug that a
      // syntax-only check cannot see. Assert the partial's own markup
      // (`boolean-field.eta`'s `<hlm-switch>`) actually made it into the
      // output, so this test fails on either failure mode.
      expect(out).to.include('<hlm-switch');
    });
  });

  it('(complementary) a schema with no boolean property still renders a parseable form, with NO boolean widget markup', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'readonly-widget');
      const out = render(TEMPLATE_FORM, buildTemplateData(schema));

      const errors = getSyntaxErrors(out);
      expect(
        errors,
        `expected no syntax errors, got:\n${errors.map((e) => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('\n')}`,
      ).to.have.lengthOf(0);

      // Judgment Day round 1 (confirmed warning): this case is a
      // "complementary" negative control against the test above — it must
      // prove `boolean-field.eta` genuinely never fired, not merely that
      // ANOTHER, unrelated schema happens to also parse. Without this
      // assertion the test would still pass if the fixture accidentally
      // gained a boolean property (or a widget bug rendered a switch that
      // still happened to parse), silently losing its complementary value.
      expect(out).to.not.include('<hlm-switch');
    });
  });

  /**
   * Task 2.3 — a crash mid-emission does not just corrupt the crashing file,
   * it silently drops every file queued AFTER it (measured on 2026-09-02:
   * `access-token.columns.ts` and `data-access/access-token.graphql.ts` were
   * already written by the time the run died rendering the form component,
   * and everything queued after it in `features/` was never reached).
   *
   * SCOPE NOTE: the real crash happens inside `formatCode()`
   * (`file-writer.ts`/`prettier-engine.ts`) when the CONSUMER project's real
   * Prettier parses the malformed output — `packages/cli`'s own workspace has
   * no `prettier` dependency (verified: `createRequire` from this package's
   * `package.json` cannot resolve it), so `formatCode` no-ops here and a
   * mid-write abort cannot be reproduced through Prettier in this suite. What
   * CAN be pinned here, self-contained, is the pair the real incident
   * actually needs: (a) every file the run queues for a boolean-property
   * module is WRITTEN (file-tree completeness — this is what "everything
   * after the crash point" means once nothing aborts), and (b) every one of
   * those `.ts` files individually PARSES, so a future backtick-class bug in
   * ANY of these templates — not only `boolean-field.eta` — fails this test
   * even without Prettier in the loop. The end-to-end proof that the real
   * `formatCode` abort no longer happens lives in task 2.6 (real consumer
   * regen).
   */
  describe('a boolean-property module emits its full file surface (task 2.3)', () => {
    let tempDir: string;
    let originalCwd: string;

    const bcName = 'iam';
    const modName = 'label';
    const modKebab = toKebabCase(modName);

    function makeSchema(): ModuleDefinitionSchema {
      return {
        aggregateName: 'IamLabel',
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
          { name: 'isActive', nullable: false, type: 'boolean' },
        ],
        boundedContextName: bcName,
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        moduleName: modName,
        moduleNames: 'labels',
      };
    }

    function modulePath(...segments: string[]): string {
      const bcKebab = toKebabCase(bcName);
      return join(
        'src',
        'app',
        'domains',
        'admin',
        'apps',
        bcKebab,
        modKebab,
        ...segments,
      );
    }

    // Every file the template tree queues for a non-embeddable, non-dialog,
    // non-i18n module (form-embed and the i18n translations cell are excluded
    // by their own gates, unrelated to Defect A — see front.handler.ts).
    const expectedRelativePaths = [
      modulePath(`${modKebab}.columns.ts`),
      modulePath('index.ts'),
      modulePath('data-access', `${modKebab}.detail-config.ts`),
      modulePath('data-access', `${modKebab}.graphql.ts`),
      modulePath('data-access', `${modKebab}.list-config.ts`),
      modulePath('data-access', `${modKebab}.resolvers.ts`),
      modulePath('data-access', 'index.ts'),
      modulePath('features', `${modKebab}-detail.component.ts`),
      modulePath('features', `${modKebab}-form.component.ts`),
      modulePath('features', `${modKebab}-list-actions-cell.component.ts`),
      modulePath('features', `${modKebab}-list.component.ts`),
      modulePath('features', 'index.ts'),
    ];

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-boolean-field-emission-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('writes every queued file for the module, and every one of them parses', async () => {
      const schema = makeSchema();
      await generateModuleFiles(buildFileEmissionCtx(schema), makeFileEmissionResult());

      const missing = expectedRelativePaths.filter((p) => !fs.existsSync(p));
      expect(missing, `missing files:\n${missing.join('\n')}`).to.have.lengthOf(0);

      const brokenFiles: string[] = [];
      for (const relativePath of expectedRelativePaths) {
        if (!relativePath.endsWith('.ts')) continue;
        const content = fs.readFileSync(relativePath, 'utf8');
        if (getSyntaxErrors(content).length > 0) brokenFiles.push(relativePath);
      }

      expect(brokenFiles, `files with syntax errors:\n${brokenFiles.join('\n')}`).to.have.lengthOf(0);
    });
  });
});
