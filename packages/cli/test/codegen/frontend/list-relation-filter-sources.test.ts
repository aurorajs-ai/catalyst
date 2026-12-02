/**
 * Typed table filters (add-typed-table-filters, design D3/D12): the generated list component creates
 * one relation data source per foreign-key relation column, keys them by column id and hands the map
 * to the filter builder and to the URL working-state binding. A module with no FK relation emits none
 * of it.
 *
 * Fixtures: `iam/typed-filters` (many-to-one over a uuid-labelled and a text-labelled target, plus a
 * one-to-one with `field`) and `iam/json-column-search-eligibility` (no relation).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ts } from 'ts-morph';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const LIST_TEMPLATE = `${getTemplatesDir()}/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`;

function renderList(moduleName: string): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const schema: ModuleDefinitionSchema = loadSchema('iam', moduleName);
    return render(LIST_TEMPLATE, {
      gender: GENDER,
      genderKey: 'M',
      i18nStrategy: schema.i18nStrategy ?? 'embedded',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    });
  } finally {
    process.chdir(previous);
  }
}

function syntaxErrors(source: string): string[] {
  const { diagnostics } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: 'list.component.ts',
    reportDiagnostics: true,
  });
  return (diagnostics ?? []).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
}

describe('frontend codegen — list relation filter sources', () => {
  describe('module with foreign-key relations', () => {
    const out = renderList('typed-filters');

    it('the render parses', () => {
      expect(syntaxErrors(out)).to.deep.equal([]);
    });

    it('creates one source per FK relation over its target, with the target display template', () => {
      expect(out).to.include(
        [
          'protected readonly sectionFilterSource = useRelationFilterSource<IamSectionIdDisplay>({',
          '    listConfig: SECTION_ID_DISPLAY_LIST_CONFIG,',
          '    searchColumns: getSearchableColumnIds(getSectionIdDisplayStandaloneColumns({ translator: this.transloco })),',
          "    displayFieldTemplate: '{id}',",
          '  });',
        ].join('\n'),
      );
      expect(out).to.include(
        [
          'protected readonly tagFilterSource = useRelationFilterSource<IamTag>({',
          '    listConfig: TAG_LIST_CONFIG,',
          '    searchColumns: getSearchableColumnIds(getTagStandaloneColumns({ translator: this.transloco })),',
          "    displayFieldTemplate: '{name}',",
          '  });',
        ].join('\n'),
      );
      expect(out).to.include('protected readonly primaryTagFilterSource = useRelationFilterSource<IamTag>({');
      expect(out.match(/useRelationFilterSource</g)).to.have.length(3);
    });

    it('keys one map by column id', () => {
      expect(out).to.include(
        [
          'protected readonly relationFilterSources = {',
          "    'section.id': this.sectionFilterSource,",
          "    'tag.name': this.tagFilterSource,",
          "    'primaryTag.name': this.primaryTagFilterSource,",
          '  };',
        ].join('\n'),
      );
    });

    it('passes the map to the builder and to the URL working state', () => {
      expect(out).to.match(
        /<au-table-filters[^>]*\[columns\]="filterableColumns\(\)"\s+\[relationSources\]="relationFilterSources"\s+\[value\]="paginated\.filters\.value\(\)"\s+\(filtersChange\)="paginated\.setFilters\(\$event\)"/,
      );
      expect(out).to.match(/useUrlWorkingState\(\{[\s\S]*?relationSources: this\.relationFilterSources,[\s\S]*?\}\);/);
    });

    it('imports the preset and every target symbol once', () => {
      expect(out).to.match(/import \{[^}]*\buseRelationFilterSource\b[^}]*\} from '@aurora'/);
      expect(out.match(/\bTAG_LIST_CONFIG,?\s/g)!.length).to.be.greaterThan(0);
      expect(out.match(/import \{[^}]*\bTAG_LIST_CONFIG\b/g)).to.have.length(1);
      expect(out.match(/import \{[^}]*\bgetTagStandaloneColumns\b/g)).to.have.length(1);
    });
  });

  describe('list-config import path', () => {
    it('imports a same-BC target list-config from its data-access sub-barrel, not the root barrel', () => {
      const out = renderList('typed-filters');

      expect(out).to.match(/import \{ TAG_LIST_CONFIG \} from '\.\.\/\.\.\/tag\/data-access'/);
      expect(out).to.not.match(/_LIST_CONFIG \} from '\.\.\/\.\.\/(tag|section-id-display)'/);
    });

    it('imports a cross-BC target list-config from its data-access sub-barrel, not the root barrel', () => {
      const out = renderList('cross-bc-filter');

      expect(out).to.match(/import \{ COUNTRY_LIST_CONFIG \} from '\.\.\/\.\.\/\.\.\/common\/country\/data-access'/);
      expect(out).to.not.match(/_LIST_CONFIG \} from '\.\.\/\.\.\/\.\.\/common\/country'/);
    });
  });

  describe('module without a foreign-key relation', () => {
    const out = renderList('json-column-search-eligibility');

    it('the render parses', () => {
      expect(syntaxErrors(out)).to.deep.equal([]);
    });

    it('emits no source, no map and no relationSources argument', () => {
      expect(out).to.not.include('useRelationFilterSource');
      expect(out).to.not.include('relationFilterSources');
      expect(out).to.not.include('relationSources');
    });

    it('still binds the filters to the paginated table', () => {
      expect(out).to.include('(filtersChange)="paginated.setFilters($event)"');
    });
  });
});
