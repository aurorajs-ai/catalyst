/**
 * Frontend codegen — relation path placeholders in `front.displayField`
 * (`'{tenant.name} ({code})'`). The path in the TARGET's display field declares the relation every
 * selector of that target loads: resolver option queries, the by-id reload of the record's linked
 * values, the async search lists and the relation filter sources. Flat targets keep today's output.
 *
 * Fixtures: `iam/dotted-target` (label `{tenant.name} ({code})`), `iam/dotted-consumer` (a
 * many-to-one to the dotted target, one to the flat `iam/permission`, and a many-to-many to the
 * dotted target) and `iam/dialog-m2m` (flat targets only, the byte-identity baseline).
 */

import {expect} from 'chai'
import {readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import ts from 'typescript'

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

/**
 * The runtime `expandDisplayFieldTemplate` the generated selectors label with, read from the
 * packager mirror (its folder is not an ES module package, so it is transpiled, not imported).
 */
const expandDisplayFieldTemplate = (() => {
  const source = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../../../src/templates/frontend/application/src/@aurora/lib/expand-display-field-template.ts'),
    'utf8',
  )
  const js = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText
  const exports: Record<string, unknown> = {}
  // eslint-disable-next-line no-new-func
  new Function('exports', js)(exports)
  return exports.expandDisplayFieldTemplate as (template: string, item: Record<string, unknown>) => string
})()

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

    it('emits no nested relations on the async variant of a flat module either, only the record keys (byte-identical baseline)', () => {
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

    /** Minimal synchronous stand-ins for the rxjs operators the emitted helper uses. */
    type Sync<T> = {pipe: (...ops: Array<(o: Sync<unknown>) => Sync<unknown>>) => Sync<unknown>; value: T}
    const sync = <T>(value: T): Sync<T> => ({
      pipe(...ops) {
        let current: Sync<unknown> = sync(value)
        for (const op of ops) current = op(current)
        return current
      },
      value,
    })

    /**
     * Transpiles the emitted `with<Mod>LinkedLabels` function and runs it against `item`, with
     * `queryPaginate` (paginate rows) and `queryGet` (plain array) answering from `targets`, rows
     * filtered by the `where.id.in` they receive.
     */
    function runLinkedLabels(
      out: string,
      item: Record<string, unknown>,
      targets: Array<Record<string, unknown>>,
      keys?: string[],
    ) {
      const fn = out.match(/export function withDottedConsumerLinkedLabels\([\s\S]*?\n\}\n/)
      expect(fn, 'withDottedConsumerLinkedLabels must be emitted').to.not.equal(null)
      const js = ts.transpileModule(fn![0], {compilerOptions: {target: ts.ScriptTarget.ES2022}}).outputText
      type Call = {fetcher: 'queryGet' | 'queryPaginate'; key: string; variables: {query: {limit?: number; relations: unknown; where: {id: {in: string[]}}}}}
      const calls: Call[] = []
      const matching = (variables: Call['variables']) =>
        targets.filter((row) => variables.query.where.id.in.includes(row.id as string))
      const queryPaginate = (_doc: unknown, key: string, variables: Call['variables']) => {
        calls.push({fetcher: 'queryPaginate', key, variables})
        return sync({rows: matching(variables)})
      }

      const queryGet = (_doc: unknown, key: string, variables: Call['variables']) => {
        calls.push({fetcher: 'queryGet', key, variables})
        return sync(matching(variables))
      }

      const forkJoin = (sources: Record<string, Sync<unknown>>) =>
        sync(Object.fromEntries(Object.entries(sources).map(([key, source]) => [key, source.value])))
      const map = (project: (value: unknown) => unknown) => (source: Sync<unknown>) => sync(project(source.value))
      const runInInjectionContext = (_injector: unknown, run: () => unknown) => run()
      const body =
        js.replace(/^export /m, '') +
        (keys ? '\nreturn withDottedConsumerLinkedLabels(null, item, keys);' : '\nreturn withDottedConsumerLinkedLabels(null, item);')
      const listConfig = {getKey: 'iamGetDottedTargets', paginationKey: 'iamPaginateDottedTargets', queryGet: {}, queryPagination: {}}
      // eslint-disable-next-line no-new-func
      const result = new Function(
        'queryPaginate', 'queryGet', 'forkJoin', 'of', 'map', 'runInInjectionContext', 'DOTTED_TARGET_LIST_CONFIG', 'item', 'keys', body,
      )(queryPaginate, queryGet, forkJoin, sync, map, runInInjectionContext, listConfig, item, keys) as Sync<Record<string, unknown>>
      return {calls, result: result.value}
    }

    const TARGETS = [
      {code: 'B123', id: 't1', tenant: {name: 'Acme SL'}},
      {code: 'C456', id: 't2', tenant: {name: 'Beta SA'}},
    ]
    const RECORD = {
      id: 'c1',
      partners: [{code: 'B123', id: 't1'}, null, {code: 'C456', id: 't2'}],
      reviewer: {id: 'r1', name: 'Reviewer'},
      target: {code: 'B123', id: 't1'},
    }

    it('reloads an async many-to-one linked value from its target by id, with the label relations', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const {calls, result} = runLinkedLabels(out, RECORD, TARGETS)

      const targetCall = calls.find((call) => call.variables.query.where.id.in.includes('t1') && call.variables.query.limit === 1)
      expect(targetCall?.key).to.equal('iamPaginateDottedTargets')
      expect(targetCall?.variables.query).to.deep.equal({limit: 1, relations: {tenant: true}, where: {id: {in: ['t1']}}})
      expect(expandDisplayFieldTemplate('{tenant.name} ({code})', result.target as Record<string, unknown>)).to.equal(
        'Acme SL (B123)',
      )
    })

    it('reloads async many-to-many linked values by their ids, so [selected] labels resolve the relation', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const {calls, result} = runLinkedLabels(out, RECORD, TARGETS)

      expect(calls.map((call) => call.variables.query.where.id.in)).to.deep.include(['t1', 't2'])
      const partners = result.partners as Array<Record<string, unknown> | null>
      expect(partners[1], 'the original order and its null element are kept').to.equal(null)
      expect(
        partners.flatMap((partner) => (partner ? [expandDisplayFieldTemplate('{tenant.name} ({code})', partner)] : [])),
      ).to.deep.equal(['Acme SL (B123)', 'Beta SA (C456)'])
    })

    it('never reloads a linked value whose target label is flat, and keeps the rest of the record', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const {calls, result} = runLinkedLabels(out, RECORD, TARGETS)

      expect(calls).to.have.length(2)
      expect(result.reviewer).to.deep.equal(RECORD.reviewer)
      expect(result.id).to.equal('c1')
    })

    it('sends no lookup for an empty link', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const {calls, result} = runLinkedLabels(out, {id: 'c1', partners: [], target: null}, TARGETS)

      expect(calls).to.have.length(0)
      expect(result.target).to.equal(null)
      expect(result.partners).to.deep.equal([])
    })

    it('the sync many-to-many search select is reloaded too, the sync single and multiple-select are not', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', {partners: WidgetType.MULTIPLE_SEARCH_SELECT})
      const {calls} = runLinkedLabels(out, RECORD, TARGETS)

      expect(calls.map((call) => call.variables.query.where.id.in)).to.deep.equal([['t1', 't2']])
      expect(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer')).to.not.include('LinkedLabels')
    })

    it('a sync widget reloads through queryGet, the loader of its options (works with paginate excluded)', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', {partners: WidgetType.MULTIPLE_SEARCH_SELECT})
      const fn = out.match(/export function withDottedConsumerLinkedLabels\([\s\S]*?\n\}\n/)![0]
      const {calls, result} = runLinkedLabels(out, RECORD, TARGETS)

      expect(fn).to.include('queryGet(DOTTED_TARGET_LIST_CONFIG.queryGet, DOTTED_TARGET_LIST_CONFIG.getKey')
      expect(fn).to.not.include('queryPagination')
      expect(calls).to.deep.equal([
        {fetcher: 'queryGet', key: 'iamGetDottedTargets', variables: {query: {relations: {tenant: true}, where: {id: {in: ['t1', 't2']}}}}},
      ])
      const partners = (result.partners as Array<Record<string, unknown> | null>).filter((p) => p !== null)
      expect(partners.map((partner) => expandDisplayFieldTemplate('{tenant.name} ({code})', partner))).to.deep.equal([
        'Acme SL (B123)',
        'Beta SA (C456)',
      ])
    })

    it('an async widget reloads through queryPaginate, the loader of its options', () => {
      const {calls} = runLinkedLabels(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC), RECORD, TARGETS)

      expect(calls.map((call) => call.fetcher)).to.deep.equal(['queryPaginate', 'queryPaginate'])
    })

    it('never changes which ids are linked: a row the target does not return keeps its original value', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const record = {...RECORD, target: {code: 'C456', id: 't2'}}
      const {result} = runLinkedLabels(out, record, [TARGETS[0]])

      expect(result.target).to.deep.equal({code: 'C456', id: 't2'})
      expect(result.partners).to.deep.equal([TARGETS[0], null, {code: 'C456', id: 't2'}])
    })

    it('reloads only the requested properties when given keys', () => {
      const {calls, result} = runLinkedLabels(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC), RECORD, TARGETS, [
        'partners',
      ])

      expect(calls.map((call) => call.variables.query.where.id.in)).to.deep.equal([['t1', 't2']])
      expect(result.target).to.deep.equal(RECORD.target)
    })

    it('the detail resolver pipes its record through the lookup', () => {
      const detail = detailBlock(renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC))

      expect(detail).to.include('const injector = inject(Injector);')
      expect(detail).to.include('switchMap((item) => withDottedConsumerLinkedLabels(injector, item)),')
    })

    it('without findById no resolver pipes the record: no inject or switchMap import', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC, (schema) => ({
        ...schema,
        excludedOperations: ['findById'],
      }))

      expect(out).to.include('export function withDottedConsumerLinkedLabels(')
      expect(out).to.include("import { Injector, runInInjectionContext } from '@angular/core';")
      expect(out).to.not.include('switchMap')
    })

    it('keeps the detail constraint free of nested relations, also on a tenant-scoped consumer', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC, (schema) => ({...schema, hasTenant: true}))
      const detail = detailBlock(out)

      expect(detail).to.include('constraint: { relations: { partners: true, target: true, reviewer: true } }')
      expect(detail).to.not.match(/constraint: \{ relations: \{[^\n]*\{ relations:/)
    })

    it('leaves the list resolver constraint with the plain many-to-many entry', () => {
      const out = renderTemplate(TEMPLATE_RESOLVERS, 'dotted-consumer', ASYNC)
      const list = out.slice(0, out.indexOf('NewResolver'))

      expect(list).to.include('partners: true')
      expect(list).to.not.include('relations: { tenant: true } },')
    })
  })

  describe('list component: dialog-mode edit', () => {
    const toDialog = (schema: ModuleDefinitionSchema): ModuleDefinitionSchema => ({...schema, front: {...schema.front, detailMode: 'dialog'}})

    it('reloads only the many-to-many [selected] values before seeding the dialog form', () => {
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-consumer', ASYNC, toDialog)
      const onEdit = out.match(/async onEdit\([\s\S]*?\n {2}\}\n/)

      expect(onEdit).to.not.equal(null)
      expect(onEdit![0]).to.include('withDottedConsumerLinkedLabels(this.injector, await this.shell.fetchForEdit(')
      expect(onEdit![0]).to.include("}), ['partners']),")
      expect(onEdit![0]).to.include('this.dialogInitial.set(obj);')
      expect(out).to.include('private readonly injector = inject(Injector);')
      expect(out).to.match(/import \{[^}]*withDottedConsumerLinkedLabels[^}]*\} from '\.\.\/data-access\/dotted-consumer\.resolvers';/)
    })

    it('a dialog whose only qualifying property is an async to-one sends no reload', () => {
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-consumer', {targetId: WidgetType.ASYNC_SEARCH_SELECT}, toDialog)
      const flat = renderTemplate(TEMPLATE_LIST, 'dotted-consumer', {targetId: WidgetType.ASYNC_SEARCH_SELECT}, (schema) => ({
        ...toDialog(schema),
        aggregateProperties: schema.aggregateProperties.map((p) =>
          p.name === 'targetId' ? {...p, relationship: {...p.relationship!, modulePath: 'iam/permission'}} : p,
        ),
      }))

      expect(out).to.not.include('LinkedLabels')
      expect(out.match(/async onEdit\([\s\S]*?\n {2}\}\n/)![0]).to.equal(flat.match(/async onEdit\([\s\S]*?\n {2}\}\n/)![0])
    })

    it('a dialog without record-labelled dotted selectors keeps its edit path', () => {
      const out = renderTemplate(TEMPLATE_LIST, 'dotted-consumer', {}, toDialog)

      expect(out).to.not.include('LinkedLabels')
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

    it('multiple-select renders an optional-chained interpolation', () => {
      const out = renderTemplate(TEMPLATE_FORM, 'dotted-consumer', SELECT)

      expect(out.match(/\{\{ option\.tenant\?\.name \}\} \(\{\{ option\.code \}\}\)/g)).to.have.length(1)
    })

    it('the multiple-select trigger label resolves from the same template', () => {
      const out = renderTemplate(TEMPLATE_FORM, 'dotted-consumer', {...SELECT, partners: WidgetType.MULTIPLE_SELECT})

      expect(out).to.include("itemLabelOf(this.partnerOptions, '{tenant.name} ({code})')")
    })

    it('the single select passes the template verbatim to toOptions, with no trigger label function', () => {
      const out = renderTemplate(TEMPLATE_FORM, 'dotted-consumer', SELECT)

      expect(out).to.include("[options]=\"targetOptions() | toOptions:'{tenant.name} ({code})'\"")
      expect(out).to.not.include('targetItemToString')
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
