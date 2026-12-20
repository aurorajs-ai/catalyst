/**
 * Regression guard (T-515) — the bulk delete handler returns and emits exactly the rows the DELETE
 * removes.
 *
 * The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
 * `aggregation`. The read behind the response and the `<bc>.<module>.deleted` event must therefore
 * carry only `where` and `relations` (which shapes the loaded children and never removes a parent
 * row), or a windowed or aggregated client statement lists fewer rows than were deleted.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.ts';

const HANDLER = `${getTemplatesDir()}/backend/@app/__module_name__/application/delete/__bounded_context_name__-delete-__module_names__.handler.ts.eta`;

const SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

const renderHandler = (schema: ModuleDefinitionSchema): string =>
  render(HANDLER, {
    gender: GENDER,
    genderKey: 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  });

describe('backend codegen — bulk delete handler read scope', () => {
  it('reads the rows to return with the where and the relations of the client statement and of the constraint', () => {
    const out = renderHandler(SCHEMA);
    const read = out.slice(
      out.indexOf('getService.main('),
      out.indexOf('deleteService.main('),
    );

    expect(read).to.match(
      /queryStatement\?\.where && \{ where: queryStatement\.where \}/,
    );
    expect(read).to.match(
      /queryStatement\?\.relations && \{ relations: queryStatement\.relations \}/,
    );
    expect(read).to.match(/constraint\?\.where && \{ where: constraint\.where \}/);
    expect(read).to.match(
      /constraint\?\.relations && \{ relations: constraint\.relations \}/,
    );
    expect(read).to.not.match(/getService\.main\(\s*queryStatement,/);
  });

  it('drops limit, offset, order and aggregation from the read', () => {
    const out = renderHandler(SCHEMA);
    const read = out.slice(
      out.indexOf('getService.main('),
      out.indexOf('deleteService.main('),
    );

    expect(read).to.not.match(/order|limit|offset|aggregation/);
  });

  it('never sets relations to undefined: the Query DSL validator rejects the key without a value', () => {
    const out = renderHandler(SCHEMA);
    const read = out.slice(
      out.indexOf('getService.main('),
      out.indexOf('deleteService.main('),
    );

    expect(read).to.not.match(
      /relations: (queryStatement|constraint)\?\.relations/,
    );
  });

  it('never sets where to undefined: a bulk delete without where must reach the repository 400, not the Query DSL validator', () => {
    const out = renderHandler(SCHEMA);
    const read = out.slice(
      out.indexOf('getService.main('),
      out.indexOf('deleteService.main('),
    );

    expect(read).to.not.match(/where: (queryStatement|constraint)\?\.where/);
  });

  it('still hands the whole statement and the constraint to the delete', () => {
    const out = renderHandler(SCHEMA);
    const del = out.slice(out.indexOf('deleteService.main('));

    expect(del).to.match(
      /deleteService\.main\(\s*queryStatement,\s*constraint,\s*handlerMeta,?\s*\)/,
    );
  });
});
