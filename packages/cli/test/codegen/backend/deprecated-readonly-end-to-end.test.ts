/**
 * Spec-conformity fix (task 8.2, finding P4) — `readonly-property-semantics`:
 * "The deprecated spelling in the YAML still emits the canonical key" was
 * covered only by composition (a schema-loader normalization test plus a
 * `makeScalarEntry` unit test over an already-normalized `Property`). This
 * test walks the REAL path end to end: a YAML file on disk declaring the
 * deprecated `readonly: true` spelling, through the actual `loadSchema`
 * loader, into the real `.eta` field-schema template — asserting the
 * emitted entry declares `readOnly: true` and NEVER `readonly: true`.
 */

import { expect } from 'chai';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import YAML from 'yaml';

import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const FIELD_SCHEMA_TEMPLATE = path.join(
  getTemplatesDir(),
  'backend',
  '@app',
  '__module_name__',
  'domain',
  '__bounded_context_name__-__module_name__.field-schema.ts.eta',
);

describe('backend codegen — deprecated "readonly" YAML spelling emits the canonical key end to end (readonly-property-semantics, P4)', () => {
  let tempDir: string;
  let originalWarn: typeof console.warn;

  beforeEach(() => {
    tempDir = path.join(tmpdir(), `aurora-deprecated-readonly-e2e-${Date.now()}`);
    mkdirSync(tempDir, { recursive: true });
    // The loader emits a deprecation warning for this exact fixture — expected,
    // and irrelevant to this test's assertions; silence it to keep output clean.
    originalWarn = console.warn;
    console.warn = () => {};
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
    console.warn = originalWarn;
  });

  it('loads a deprecated "readonly: true" property and renders "readOnly: true" in the field schema, never "readonly: true"', () => {
    const schemaDir = path.join(tempDir, 'cliter', 'iam');
    mkdirSync(schemaDir, { recursive: true });
    writeFileSync(
      path.join(schemaDir, 'widget.aurora.yaml'),
      YAML.stringify({
        aggregateName: 'IamWidget',
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          {
            enumOptions: ['PENDING', 'DONE'],
            name: 'status',
            nullable: false,
            readonly: true,
            type: 'enum',
          },
        ],
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        moduleName: 'widget',
        moduleNames: 'widgets',
      }),
      'utf8',
    );

    const schema = loadSchema('iam', 'widget', tempDir);
    const output = render(FIELD_SCHEMA_TEMPLATE, { schema });

    expect(output).to.match(/name: 'status',[\s\S]*?readOnly: true,/);
    expect(output).to.not.include('readonly: true');
  });
});
