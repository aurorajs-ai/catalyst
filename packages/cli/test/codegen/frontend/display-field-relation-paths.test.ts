/**
 * Frontend codegen — relation path placeholders in `front.displayField`
 * (`'{tenant.name} ({code})'`). The path in the TARGET's display field declares the relation every
 * selector of that target loads: resolver option queries, the detail resolver's linked values, the
 * async search lists and the relation filter sources. Flat targets keep today's output.
 *
 * Fixtures: `iam/dotted-target` (label `{tenant.name} ({code})`), `iam/dotted-consumer` (a
 * many-to-one to the dotted target, one to the flat `iam/permission`, and a many-to-many to the
 * dotted target) and `iam/dialog-m2m` (flat targets only, the byte-identity baseline).
 */

import {expect} from 'chai'
import {readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

import type {ModuleDefinitionSchema} from '../../../src/generator/domain/model.js'

import {GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE} from '../../../src/generator/domain/config.js'
import {hasI18nProperties} from '../../../src/generator/domain/property-filters.js'
import {loadSchema} from '../../../src/generator/domain/schema-loader.js'
import {WidgetType} from '../../../src/generator/domain/widget-type.js'
import {render} from '../../../src/generator/engine/template-engine.js'

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const SNAPSHOTS_DIR = join(FIXTURES_DIR, 'snapshots')
const MODULE = 'frontend/module/__module_name__'
const TEMPLATE_RESOLVERS = `${MODULE}/data-access/__module_name__.resolvers.ts.eta`
const TEMPLATE_DETAIL = `${MODULE}/features/__module_name__-detail.component.ts.eta`
const TEMPLATE_LIST = `${MODULE}/features/__module_name__-list.component.ts.eta`
const TEMPLATE_FORM = `${MODULE}/features/__module_name__-form.component.ts.eta`
const TEMPLATE_COLUMNS = `${MODULE}/__module_name__.columns.ts.eta`

type Widgets = Record<string, string>

function renderTemplate(
  template: string,
  module: string,
  widgets: Widgets = {},
  override: (schema: ModuleDefinitionSchema) => ModuleDefinitionSchema = (schema) => schema,
): string {
  const previous = process.cwd()
  process.chdir(FIXTURES_DIR)
  try {
    const loaded = loadSchema('iam', module)
    const schema = override({
      ...loaded,
      aggregateProperties: loaded.aggregateProperties.map((p) =>
        widgets[p.name] ? {...p, widget: {...p.widget, type: widgets[p.name]}} : p,
      ),
    } as ModuleDefinitionSchema)
    return render(template, {
      gender: GENDER,
      genderKey: 'M',
      i18nStrategy: 'embedded',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    })
  } finally {
    process.chdir(previous)
  }
}

/** The text of `const <name> = ...;` up to its terminating statement line. */
function loaderBlock(out: string, name: string): string {
  const match = out.match(new RegExp(`const ${name.replace('$', String.raw`\$`)} = [\\s\\S]*?\\n  \\)\\.pipe\\([^\\n]*\\n`))
  expect(match, `${name} loader must be present`).to.not.equal(null)
  return match![0]
}

function asyncListBlock(out: string, rel: string): string {
  const match = out.match(new RegExp(`readonly ${rel} = useAsyncSearchList<[\\s\\S]*?\\n  \\}\\);`))
  expect(match, `${rel} useAsyncSearchList block must be present`).to.not.equal(null)
  return match![0]
}

const ASYNC: Widgets = {
  partners: WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT,
  reviewerId: WidgetType.ASYNC_SEARCH_SELECT,
  targetId: WidgetType.ASYNC_SEARCH_SELECT,
}

describe('frontend codegen — relation path display fields', () => {
  describe('resolvers: option loaders', () => {
    it('a sync widget sends the relations together with its order', () => {
      const block = loaderBlock(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer'), 'targetOptions$')

      expect(block).to.include('{ query: { order: buildSortOrder([]), relations: { tenant: true } } }')
    })

    it('an async widget sends the relations with offset, limit and order', () => {
      const block = loaderBlock(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC), 'targetOptions$')

      expect(block).to.include(
        '{ query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]), relations: { tenant: true } } }',
      )
    })

    it('a target with a flat template keeps the plain query, sync and async', () => {
      const sync = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer')
      const async = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)

      expect(loaderBlock(sync, 'reviewerOptions$')).to.include('{ query: { order: buildSortOrder([]) } }')
      expect(loaderBlock(async, 'reviewerOptions$')).to.include(
        '{ query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } }',
      )
    })

    it('emits no relations when no target declares a relation path (byte-identical baseline)', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dialog-m2m')

      expect(out).to.equal(readFileSync(join(SNAPSHOTS_DIR, 'resolvers-dialog-m2m-baseline.txt'), 'utf8'))
    })

    it('emits no relations on the async variant of a flat module either (byte-identical baseline)', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dialog-m2m', {
        permissions: WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT,
        roles: WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT,
        tenantId: WidgetType.ASYNC_SEARCH_SELECT,
      })

      expect(out).to.equal(readFileSync(join(SNAPSHOTS_DIR, 'resolvers-dialog-m2m-async-baseline.txt'), 'utf8'))
    })
  })

  describe('resolvers: the record linked values', () => {
    const detailBlock = (out: string) => {
      const match = out.match(/DetailResolver[\s\S]*$/)
      expect(match).to.not.equal(null)
      return match![0]
    }

    it('an async many-to-one carries its nested relation in the detail constraint', () => {
      const detail = detailBlock(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC))

      expect(detail).to.include('target: { relations: { tenant: true } }')
    })

    it('an async many-to-many carries the nested form instead of true', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const detail = detailBlock(out)

      expect(detail).to.include('partners: { relations: { tenant: true } }')
      expect(detail).to.not.include('partners: true')
    })

    it('an async relation to a flat target adds nothing to the detail constraint', () => {
      const detail = detailBlock(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC))

      expect(detail).to.not.include('reviewer:')
    })

    it('sync widgets keep the detail constraint as it was (no nested relations)', () => {
      const detail = detailBlock(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer'))

      expect(detail).to.include('constraint: { relations: { partners: true } }')
      expect(detail).to.not.include('target: {')
    })

    it('leaves the list resolver constraint with the plain many-to-many entry', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const list = out.slice(0, out.indexOf('NewResolver'))

      expect(list).to.include('partners: true')
      expect(list).to.not.include('tenant: true')
    })
  })

  describe('detail component: async search lists', () => {
    it('passes the derived relations for a dotted async target', () => {
      const out = renderTemplate(TEMPLATE_DETAIL, 'dotted-consumer', ASYNC)

      expect(asyncListBlock(out, 'target')).to.include('relations: { tenant: true },')
      expect(asyncListBlock(out, 'partner')).to.include('relations: { tenant: true },')
    })

    it('passes nothing for a flat async target', () => {
      const out = renderTemplate(TEMPLATE_DETAIL, 'dotted-consumer', ASYNC)

      expect(asyncListBlock(out, 'reviewer')).to.not.include('relations')
    })
  })

  describe('list component', () => {
    it('creates the relation filter source of a dotted target with the relations', () => {
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-consumer')
      const source = out.match(/targetFilterSource = useRelationFilterSource<[\s\S]*?\}\);/)

      expect(source).to.not.equal(null)
      expect(source![0]).to.include("displayFieldTemplate: '{tenant.name} ({code})'")
      expect(source![0]).to.include('relations: { tenant: true },')
    })

    it('creates the filter source of a flat target without relations', () => {
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-consumer')
      const source = out.match(/reviewerFilterSource = useRelationFilterSource<[\s\S]*?\}\);/)

      expect(source).to.not.equal(null)
      expect(source![0]).to.not.include('relations')
    })

    it('delete toast of a dotted aggregate reads its first flat field', () => {
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-target')

      expect(out).to.include('ToDelete()?.code')
      expect(out).to.not.include('?.tenant')
    })

    it('the dialog list async search list receives the relations of a dotted target', () => {
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-consumer', ASYNC, (schema) => ({
        ...schema,
        front: {...schema.front, detailMode: 'dialog'},
      }))

      expect(asyncListBlock(out, 'target')).to.include('relations: { tenant: true },')
      expect(asyncListBlock(out, 'reviewer')).to.not.include('relations')
    })
  })

  describe('list component: embed-mode sync option loader', () => {
    it('loads the declared relations, and only for the dotted target', () => {
      // The first many-to-one is the embed parent FK and loads no options: put the flat one first.
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-consumer', {}, (schema) => ({
        ...schema,
        aggregateProperties: [...schema.aggregateProperties].sort(
          (a, b) => Number(b.name === 'reviewerId') - Number(a.name === 'reviewerId'),
        ),
        front: {...schema.front, detailMode: 'dialog', embedSupport: true},
      }))

      expect(out).to.include('query: { order: buildSortOrder([]), relations: { tenant: true } },')
      expect(out).to.not.include(
        'query: { order: buildSortOrder([]), relations: { tenant: true } },\n        }),\n      ).subscribe((rows) => this.reviewerOptions',
      )
    })
  })

  describe('form component: relational partials', () => {
    const SELECT: Widgets = {partners: WidgetType.MULTIPLE_SELECT, targetId: WidgetType.SELECT}

    it('select and multiple-select render an optional-chained interpolation', () => {
      const out = renderTemplate(TEMPLATE_FORM, 'dotted-consumer', SELECT)

      expect(out.match(/\{\{ option\.tenant\?\.name \}\} \(\{\{ option\.code \}\}\)/g)).to.have.length(2)
    })

    it('the trigger label resolves from the same template', () => {
      const out = renderTemplate(TEMPLATE_FORM, 'dotted-consumer', SELECT)

      expect(out).to.include("itemLabelOf(this.targetOptions, '{tenant.name} ({code})')")
    })

    it('the search-select family passes the template verbatim to toOptions', () => {
      const out = renderTemplate(TEMPLATE_FORM, 'dotted-consumer')

      expect(out).to.include("toOptions:'{tenant.name} ({code})'")
    })
  })

  describe('columns: single-field consumers', () => {
    it('the FK column id and accessor use the first flat placeholder', () => {
      const out = renderTemplate(TEMPLATE_COLUMNS, 'dotted-consumer')

      expect(out).to.include("id: 'target.code'")
      expect(out).to.include('row.target?.code')
      expect(out).to.not.include('tenant.name')
    })
  })
})
