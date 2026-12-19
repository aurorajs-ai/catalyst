/**
 * Regeneration guard — a `readOnly: true` property keeps its mark on ALL FOUR
 * write-side surfaces, driven by ONE schema
 * (`openspec/changes/pin-module-regeneration-invariants/`, design D4).
 *
 * The suite already covers each surface on its own fixture. What it could not
 * see is a DIVERGENCE BETWEEN surfaces — the field schema keeping the mark
 * while a write DTO re-admits the column — because four tests that each pass in
 * isolation say nothing about whether they agree. Cross-surface agreement is
 * the property guarded here, and it only exists when every surface is driven by
 * the SAME fixture definition — the shared `withRegenerationFixture` helper,
 * which writes one YAML text and reads it back through the real `loadSchema`.
 *
 * The frontend form is rendered from this file for that reason: it is the
 * fourth surface of the same contract, and moving it to `test/codegen/frontend/`
 * would mean a second fixture definition and reopen the gap.
 *
 * Every assertion has its differential twin against a fixture whose `code`
 * property carries no `readOnly` flag. Without that twin a negative assertion
 * would still pass against a generator that stopped emitting the property
 * altogether.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { render } from '../../../src/generator/engine/template-engine.ts';
import {
  buildTemplateData,
  READ_ONLY_PROPERTY,
  withRegenerationFixture,
} from '../../helpers/regeneration-fixture.ts';

const TEMPLATE_FIELD_SCHEMA =
  'backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta';
const TEMPLATE_GRAPHQL =
  'backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta';
const TEMPLATE_CREATE_DTO =
  'backend/@api/__module_name__/dto/__bounded_context_name__-create-__module_name__.dto.ts.eta';
const TEMPLATE_UPDATE_BY_ID_DTO =
  'backend/@api/__module_name__/dto/__bounded_context_name__-update-__module_name__-by-id.dto.ts.eta';
const TEMPLATE_UPDATE_MANY_DTO =
  'backend/@api/__module_name__/dto/__bounded_context_name__-update-__module_names__.dto.ts.eta';
const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';

/** One emitted block paired with the surface name a failure must report. */
interface NamedBlock {
  readonly body: string;
  readonly name: string;
}

/**
 * The three write-side SDL inputs, named after the aggregate under test. Each
 * block carries its own name so a failing assertion names the surface that
 * regressed, as the delta spec requires.
 */
function inputBlocks(sdl: string, aggregateName: string): NamedBlock[] {
  const suffix = aggregateName.replace(/^Iam/, '');
  const names = [
    `IamCreate${suffix}Input`,
    `IamUpdate${suffix}ByIdInput`,
    `IamUpdate${suffix}sInput`,
  ];

  return names.map((name) => {
    const match = sdl.match(new RegExp(`input ${name}\\s*\\{([\\s\\S]*?)\\}`));
    expect(match, `SDL input ${name} must be present`).to.not.be.null;

    return { body: match![1], name };
  });
}

/**
 * Scopes an assertion to one DTO class's member list — never the whole file,
 * whose `@source blueprint/...` header is outside the contract under test.
 */
function dtoBody(rendered: string, className: string): string {
  const match = rendered.match(new RegExp(`class ${className}\\s*\\{([\\s\\S]*)\\}\\s*$`));
  expect(match, `DTO class ${className} must be present`).to.not.be.null;

  return match![1];
}

function dtoBodies(schema: ModuleDefinitionSchema): NamedBlock[] {
  const suffix = schema.aggregateName.replace(/^Iam/, '');
  const data = buildTemplateData(schema);
  const templates: [string, string][] = [
    [TEMPLATE_CREATE_DTO, `IamCreate${suffix}Dto`],
    [TEMPLATE_UPDATE_BY_ID_DTO, `IamUpdate${suffix}ByIdDto`],
    [TEMPLATE_UPDATE_MANY_DTO, `IamUpdate${suffix}sDto`],
  ];

  return templates.map(([template, name]) => ({ body: dtoBody(render(template, data), name), name }));
}

/** The emitted field-schema entry for one property, as a single string. */
function fieldSchemaEntry(schema: ModuleDefinitionSchema, propertyName: string): string {
  const rendered = render(TEMPLATE_FIELD_SCHEMA, buildTemplateData(schema));
  const match = rendered.match(new RegExp(`\\{[^{}]*name: '${propertyName}',[^{}]*\\}`));
  expect(match, `field-schema entry for ${propertyName} must be present`).to.not.be.null;

  return match![0];
}

describe('backend codegen — a readOnly property is honored identically on all four write-side surfaces', () => {
  describe('a property declaring readOnly: true', () => {
    it('is marked readOnly in the emitted field schema', () => {
      withRegenerationFixture(({ readOnlySchema }) => {
        expect(fieldSchemaEntry(readOnlySchema, READ_ONLY_PROPERTY)).to.include('readOnly: true');
      });
    });

    it('is absent from all three GraphQL SDL write inputs', () => {
      withRegenerationFixture(({ readOnlySchema }) => {
        const sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(readOnlySchema));
        for (const { body, name } of inputBlocks(sdl, readOnlySchema.aggregateName)) {
          expect(body, `${name} re-admitted the property`).to.not.include(`${READ_ONLY_PROPERTY}:`);
        }
      });
    });

    it('is absent from the create, update-by-id and update-many DTOs', () => {
      withRegenerationFixture(({ readOnlySchema }) => {
        for (const { body, name } of dtoBodies(readOnlySchema)) {
          expect(body, `${name} re-admitted the property`).to.not.match(
            new RegExp(`\\b${READ_ONLY_PROPERTY}\\b`),
          );
        }
      });
    });

    it('reaches the generated form as no control, no model entry, no default and no validator', () => {
      withRegenerationFixture(({ readOnlySchema }) => {
        const form = render(TEMPLATE_FORM, buildTemplateData(readOnlySchema));

        expect(form, 'no control').to.not.include(`id="${READ_ONLY_PROPERTY}"`);
        expect(form, 'no form field binding').to.not.include(`signalForm.${READ_ONLY_PROPERTY}`);
        expect(form, 'no model entry').to.not.match(new RegExp(`\\b${READ_ONLY_PROPERTY}\\s*:`));
        expect(form, 'no default').to.not.include(`init?.${READ_ONLY_PROPERTY}`);
        expect(form, 'no validator').to.not.include(`path.${READ_ONLY_PROPERTY}`);
      });
    });

    it('still reaches the read type in the SDL — readOnly restricts writes, not reads', () => {
      withRegenerationFixture(({ readOnlySchema }) => {
        const sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(readOnlySchema));
        const readType = sdl.match(/type IamRegenWidget\s*\{([\s\S]*?)\}/);
        expect(readType, 'read type must be present').to.not.be.null;
        expect(readType![1]).to.include(`${READ_ONLY_PROPERTY}:`);
      });
    });
  });

  describe('differential baseline — the same property WITHOUT the flag', () => {
    it('appears in all three GraphQL SDL write inputs', () => {
      withRegenerationFixture(({ plainSchema }) => {
        const sdl = render(TEMPLATE_GRAPHQL, buildTemplateData(plainSchema));
        for (const { body, name } of inputBlocks(sdl, plainSchema.aggregateName)) {
          expect(body, `${name} dropped a writable property`).to.include(`${READ_ONLY_PROPERTY}:`);
        }
      });
    });

    it('appears in the create, update-by-id and update-many DTOs', () => {
      withRegenerationFixture(({ plainSchema }) => {
        for (const { body, name } of dtoBodies(plainSchema)) {
          expect(body, `${name} dropped a writable property`).to.match(
            new RegExp(`\\b${READ_ONLY_PROPERTY}\\??\\s*:\\s*string;`),
          );
        }
      });
    });

    it('appears in the generated form as a control, a model entry, a default and a validator', () => {
      withRegenerationFixture(({ plainSchema }) => {
        const form = render(TEMPLATE_FORM, buildTemplateData(plainSchema));

        expect(form, 'control').to.include(`id="${READ_ONLY_PROPERTY}"`);
        expect(form, 'form field binding').to.include(`signalForm.${READ_ONLY_PROPERTY}`);
        expect(form, 'model entry').to.match(new RegExp(`\\b${READ_ONLY_PROPERTY}\\s*:`));
        expect(form, 'default').to.include(`init?.${READ_ONLY_PROPERTY}`);
        expect(form, 'validator').to.include(`path.${READ_ONLY_PROPERTY}`);
      });
    });

    it('carries no readOnly mark in the emitted field schema', () => {
      withRegenerationFixture(({ plainSchema }) => {
        expect(fieldSchemaEntry(plainSchema, READ_ONLY_PROPERTY)).to.not.include('readOnly');
      });
    });
  });
});
