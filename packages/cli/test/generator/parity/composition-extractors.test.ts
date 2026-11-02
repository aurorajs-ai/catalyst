/**
 * The entry extractors of the parity harness: each reads one kind of composition file and returns
 * its EFFECTIVE entries, with comments, quotes of layout and formatting normalised away.
 */

import { expect } from 'chai';

import {
  barrelExports,
  decoratorArrayEntries,
  dependencyEntries,
  envEntries,
  navigationEntries,
  navigationIconEntries,
  nestedObjectEntries,
  objectEntries,
  portBindingEntries,
  routeEntries,
  useGuardsEntries,
  variableArrayEntries,
  widgetProviderEntries,
} from './composition-extractors.js';

describe('parity harness — entry extractors', () => {
  it('variableArrayEntries lists the elements of a typed array constant', () => {
    const text = `export const providers: Provider[] = [
  A, // comment
  { provide: T, useExisting: A },
];`;

    expect(variableArrayEntries(text, 'providers')).to.deep.equal(['A', '{provide: T,useExisting: A}']);
    expect(variableArrayEntries(text, 'missing')).to.deep.equal([]);
  });

  it('useGuardsEntries lists the arguments of the UseGuards call, spreads included', () => {
    const text = `export function Auth() {
  return applyDecorators(Permissions(), UseGuards(...authenticationGuards));
}`;

    expect(useGuardsEntries(text)).to.deep.equal(['...authenticationGuards']);
  });

  it('decoratorArrayEntries lists the elements of an @Module array, ignoring comments and layout', () => {
    const text = `@Module({
  imports: [
    // a comment
    CoreModule.forRoot({
      schema: x, // trailing
      relations: y,
    }),
    ToolsModule,
    ...projectModules
  ],
  exports: [],
})
export class AppModule {}`;

    expect(decoratorArrayEntries(text, 'AppModule', 'imports')).to.deep.equal([
      'CoreModule.forRoot({schema: x,relations: y})',
      'ToolsModule',
      '...projectModules',
    ]);
    expect(decoratorArrayEntries(text, 'AppModule', 'exports')).to.deep.equal([]);
  });

  it('objectEntries lists spreads and properties of an exported object, with values', () => {
    const text = `export const auroraDrizzleSchema = {
  ...toolsSchema,
  extra: 1,
};`;

    expect(objectEntries(text, 'auroraDrizzleSchema')).to.deep.equal([
      '...toolsSchema',
      'extra: 1',
    ]);
  });

  it('objectEntries reads a typed registry and nothing else when the object is empty', () => {
    const text = `export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
};`;

    expect(objectEntries(text, 'auroraFieldSchemas')).to.deep.equal([]);
  });

  it('nestedObjectEntries flattens the callback result of defineRelationsPart to owner.label', () => {
    const text = `const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  reportingReportFavorite: {
    account: r.one.iamAccount({ from: r.a.accountId, to: r.iamAccount.id }),
  },
}));`;

    expect(nestedObjectEntries(text, 'crossBcRelations')).to.deep.equal([
      'reportingReportFavorite.account: r.one.iamAccount({from: r.a.accountId,to: r.iamAccount.id})',
    ]);
  });

  it('nestedObjectEntries returns nothing for an empty callback result', () => {
    const text = `const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({}));`;

    expect(nestedObjectEntries(text, 'crossBcRelations')).to.deep.equal([]);
  });

  it('barrelExports lists export declarations and ignores the empty marker', () => {
    expect(barrelExports(`export {};`)).to.deep.equal([]);
    expect(
      barrelExports(`export * from './a.bridge.js';\nexport { B } from "./b.js";`),
    ).to.deep.equal(["export * from './a.bridge.js'", 'export {B} from "./b.js"']);
  });

  it('routeEntries lists the children of the top route', () => {
    const text = `export default [
  {
    path: '',
    children: [
      { path: 'iam', loadChildren: () => import('./apps/iam/iam.routes') },
      ...projectRoutes,
    ],
  },
] satisfies Routes;`;

    expect(routeEntries(text)).to.deep.equal([
      "{path: 'iam',loadChildren: () => import('./apps/iam/iam.routes')}",
      '...projectRoutes',
    ]);
  });

  it('navigationEntries lists the elements of each section, unwrapping satisfies', () => {
    const text = `export const navigationData = () => ({
  projects: [
    ...projectNavigation.projects,
  ] satisfies NavItem[],
  navMain: [
    { title: 'IAM' },
  ] satisfies NavItem[],
  navSecondary: [] satisfies NavItem[],
});`;

    expect(navigationEntries(text)).to.deep.equal([
      { category: 'navigation.projects', entry: '...projectNavigation.projects' },
      { category: 'navigation.navMain', entry: "{title: 'IAM'}" },
    ]);
  });

  it('navigationIconEntries reads the navigationIcons object and the BC spreads of provideIcons', () => {
    const navigationData = `export const navigationIcons = { ...projectNavigationIcons };`;
    const navMain = `providers: [provideIcons({ lucideA, lucideB, ...iamIcons })]`;

    expect(navigationIconEntries(navigationData, navMain)).to.deep.equal([
      '...projectNavigationIcons',
      '...iamIcons',
    ]);
  });

  it('widgetProviderEntries lists the elements of auroraWidgetProviders', () => {
    const text = `export const auroraWidgetProviders: EnvironmentProviders[] = [\n  ...iamWidgetProviders,\n];`;

    expect(widgetProviderEntries(text)).to.deep.equal(['...iamWidgetProviders']);
  });

  it('portBindingEntries keeps the LAST useClass binding of a token across the given files', () => {
    const first = `const p = [{ provide: CurrentAccountService, useClass: AnonymousAdapter }, { provide: Other, useValue: 1 }];`;
    const second = `export const auroraPortProviders = [{ provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }];`;

    expect(portBindingEntries([first, second])).to.deep.equal([
      'CurrentAccountService -> CurrentAccountIamAdapter',
    ]);
  });

  it('dependencyEntries merges pinned installs with the scaffold, resolving bare names against the declared set', () => {
    expect(
      dependencyEntries(
        ['bullmq@5.1.0', '@nestjs/bullmq', '@scope/pkg@^2'],
        new Map([['@nestjs/bullmq', '^11.0.0']]),
      ),
    ).to.deep.equal(['@nestjs/bullmq@^11.0.0', '@scope/pkg@^2', 'bullmq@5.1.0']);
  });

  it('dependencyEntries skips an install the scaffold already satisfies and keeps one that changes it', () => {
    expect(
      dependencyEntries(
        ['passport', 'drizzle-orm@1.0.0-rc.4', 'zod@3.0.0', 'same@1.0.0'],
        new Map(),
        { 'drizzle-orm': '1.0.0-rc.5', passport: '^0.7.0', same: '1.0.0' },
      ),
    ).to.deep.equal(['drizzle-orm@1.0.0-rc.4', 'zod@3.0.0']);
  });

  it('envEntries lists KEY=value of each assignment, dropping comments and spacing', () => {
    expect(
      envEntries('# header\nOAUTH_STRATEGY = none # options\n\nPORT=9080\nEMPTY=\n'),
    ).to.deep.equal(['OAUTH_STRATEGY=none', 'PORT=9080', 'EMPTY=']);
  });
});
