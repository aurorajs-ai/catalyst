import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { Property } from '../../../../src/generator/domain/model.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';
import { toPascalCase } from '../../../../src/generator/utils/string-utils.js';

interface Sandbox {
  cleanup: () => void;
  i18nDir: string;
  originalCwd: string;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-translations-'));
  const srcDir = path.join(root, 'src');
  const i18nDir = path.join(root, 'public', 'i18n', 'iam');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.mkdirSync(i18nDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
      },
    }),
    'utf8',
  );

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    i18nDir,
    originalCwd,
    root,
    srcDir,
  };
}

function makeCodeWriter(
  srcDir: string,
  moduleName: string,
  moduleNames: string,
): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamSomething',
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName,
    moduleNames,
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

function writeI18n(i18nDir: string, langCode: string, body: object): void {
  fs.writeFileSync(
    path.join(i18nDir, `${langCode}.json`),
    JSON.stringify(body, null, 2),
    'utf8',
  );
}

function readI18n(i18nDir: string, langCode: string): Record<string, unknown> {
  return JSON.parse(
    fs.readFileSync(path.join(i18nDir, `${langCode}.json`), 'utf8'),
  ) as Record<string, unknown>;
}

function hinted(name: string, hint: { example?: string; text: string }): Property {
  return {
    name,
    type: 'varchar',
    widget: { hint, property: {} as never, type: undefined as never },
  };
}

const stubProperties: Property[] = [];

describe('CodeWriter.generateFrontTranslations', () => {
  /**
   * SPEC CONFORMITY gate, finding F6b. Round 1 removed the alphabetical
   * re-sort from this patcher (it rewrote files whose keys were not sorted, on
   * every run, which is what made the new "N files patched" summary line
   * permanently non-zero). Nothing pinned the removal: a mutation run put the
   * sort back and the whole suite stayed green, because every other fixture
   * here happens to be alphabetical already, so a re-sort is a no-op on it.
   *
   * These cases use a fixture that is DELIBERATELY out of order, so a re-sort
   * is observable.
   */
  describe('key order is preserved (no re-sort)', () => {
    let sandbox: Sandbox;

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    /**
     * `Zebra` before `Alpha`, and the module sub-object last: sorting moves all three.
     *
     * The disorder IS the fixture — these tests assert that seeding a key leaves every
     * pre-existing key where the developer put it. Letting `perfectionist/sort-objects` sort it
     * would delete the very condition under test.
     */
    /* eslint-disable perfectionist/sort-objects */
    const unsortedBody = {
      Zebra: 'zebra',
      Alpha: 'alpha',
      role: { Zebra: 'zebra', Alpha: 'alpha' },
    };
    /* eslint-enable perfectionist/sort-objects */

    it('seeding a new key leaves every pre-existing key in its original position', async () => {
      writeI18n(sandbox.i18nDir, 'en', unsortedBody);

      await makeCodeWriter(sandbox.srcDir, 'role', 'roles').generateFrontTranslations(
        stubProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      // Top level: untouched keys keep their original, non-alphabetical order.
      expect(Object.keys(json).slice(0, 2)).to.deep.equal(['Zebra', 'Alpha']);
      // The patcher seeds several keys; what matters is that the pre-existing
      // ones stay put and the new ones are APPENDED, never sorted in.
      const roleKeys = Object.keys(json.role as Record<string, unknown>);
      expect(roleKeys.slice(0, 2)).to.deep.equal(['Zebra', 'Alpha']);
      expect(roleKeys).to.include('NoRolesFound');
      expect(roleKeys.indexOf('NoRolesFound')).to.be.greaterThan(1);
    });

    it('a second, idempotent run leaves the file byte-identical', async () => {
      writeI18n(sandbox.i18nDir, 'en', unsortedBody);

      // First run seeds whatever this module needs. Whatever that set is, the
      // second run has nothing left to add — and must therefore not rewrite
      // the file just because its keys are not in alphabetical order.
      await makeCodeWriter(sandbox.srcDir, 'role', 'roles').generateFrontTranslations(
        stubProperties,
        'en',
      );
      const afterFirstRun = fs.readFileSync(path.join(sandbox.i18nDir, 'en.json'), 'utf8');

      await makeCodeWriter(sandbox.srcDir, 'role', 'roles').generateFrontTranslations(
        stubProperties,
        'en',
      );

      expect(fs.readFileSync(path.join(sandbox.i18nDir, 'en.json'), 'utf8')).to.equal(
        afterFirstRun,
      );
    });
  });

  describe('No<Plural>Found seeding', () => {
    let sandbox: Sandbox;

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('seeds the English default for a new module', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'role', 'roles').generateFrontTranslations(
        stubProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      expect((json.role as Record<string, string>).NoRolesFound).to.equal(
        'No roles found.',
      );
    });

    it('seeds the Spanish default for a new module', async () => {
      writeI18n(sandbox.i18nDir, 'es', {});

      await makeCodeWriter(sandbox.srcDir, 'role', 'roles').generateFrontTranslations(
        stubProperties,
        'es',
      );

      const json = readI18n(sandbox.i18nDir, 'es');
      expect((json.role as Record<string, string>).NoRolesFound).to.equal(
        'No se encontraron roles.',
      );
    });

    it('replaces dash with space in kebab-case plurals', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(
        sandbox.srcDir,
        'bounded-context',
        'bounded-contexts',
      ).generateFrontTranslations(stubProperties, 'en');

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json['bounded-context'] as Record<string, string>;
      expect(sub.NoBoundedContextsFound).to.equal('No bounded contexts found.');
    });

    it('does not overwrite an existing key', async () => {
      writeI18n(sandbox.i18nDir, 'en', {
        role: { NoRolesFound: 'Custom message.' },
      });

      await makeCodeWriter(sandbox.srcDir, 'role', 'roles').generateFrontTranslations(
        stubProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      expect((json.role as Record<string, string>).NoRolesFound).to.equal(
        'Custom message.',
      );
    });

    it('falls back to English form for an unknown langCode', async () => {
      writeI18n(sandbox.i18nDir, 'fr', {});

      await makeCodeWriter(sandbox.srcDir, 'tag', 'tags').generateFrontTranslations(
        stubProperties,
        'fr',
      );

      const json = readI18n(sandbox.i18nDir, 'fr');
      expect((json.tag as Record<string, string>).NoTagsFound).to.equal(
        'No tags found.',
      );
    });

    it('preserves other previously-seeded keys when adding NoXxxFound', async () => {
      writeI18n(sandbox.i18nDir, 'en', {
        tag: {
          Name: 'Name',
          RowId: 'Row Id',
          Tag: 'Tag',
          TagDetails: 'Tag details',
          TagDetailsDescription: 'Fill in the tag information.',
          Title: 'Tags',
        },
      });

      await makeCodeWriter(sandbox.srcDir, 'tag', 'tags').generateFrontTranslations(
        stubProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.tag as Record<string, string>;
      expect(sub.Name).to.equal('Name');
      expect(sub.TagDetails).to.equal('Tag details');
      expect(sub.NoTagsFound).to.equal('No tags found.');
    });
  });

  describe('enum option key seeding', () => {
    let sandbox: Sandbox;

    const enumProperties: Property[] = [
      {
        enumOptions: ['MOBILE', 'EVENT_MESH'],
        name: 'type',
        type: 'enum',
      },
      {
        arrayOptions: {
          enumOptions: ['SMS', 'PUSH_NOTIFICATION'],
          type: 'enum',
        },
        name: 'channels',
        type: 'array',
      },
    ];

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('seeds a flat "<Pascal>.<OPTION>" key with a Title Case default for every scalar enum option', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'device', 'devices').generateFrontTranslations(
        enumProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.device as Record<string, string>;
      expect(sub['Type.MOBILE']).to.equal('Mobile');
      expect(sub['Type.EVENT_MESH']).to.equal('Event Mesh');
    });

    it('seeds a flat "<Pascal>.<OPTION>" key for every option of an array-of-enum property', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'device', 'devices').generateFrontTranslations(
        enumProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.device as Record<string, string>;
      expect(sub['Channels.SMS']).to.equal('Sms');
      expect(sub['Channels.PUSH_NOTIFICATION']).to.equal('Push Notification');
    });

    it('does NOT overwrite an already-localized enum option key', async () => {
      writeI18n(sandbox.i18nDir, 'en', {
        device: { 'Type.MOBILE': 'Móvil (custom)' },
      });

      await makeCodeWriter(sandbox.srcDir, 'device', 'devices').generateFrontTranslations(
        enumProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.device as Record<string, string>;
      expect(sub['Type.MOBILE']).to.equal('Móvil (custom)');
      // Sibling option on the same property must still be seeded normally.
      expect(sub['Type.EVENT_MESH']).to.equal('Event Mesh');
    });

    it('does NOT overwrite an enum option key pre-seeded with an empty string', async () => {
      // Pins the `=== undefined` guard specifically: a naive falsy check
      // (`if (!existing)`) would treat '' as "missing" and clobber it with
      // the humanized default. Only a strict undefined check preserves it.
      writeI18n(sandbox.i18nDir, 'en', {
        device: { 'Type.MOBILE': '' },
      });

      await makeCodeWriter(sandbox.srcDir, 'device', 'devices').generateFrontTranslations(
        enumProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.device as Record<string, string>;
      expect(sub['Type.MOBILE']).to.equal('');
      expect(sub['Type.EVENT_MESH']).to.equal('Event Mesh');
    });
  });

  describe('required many-to-many error key seeding (enforce-required-many-to-many-relationships)', () => {
    let sandbox: Sandbox;

    // F3 (Judgment Day round 1, user-approved): the translationKey's module segment is
    // `moduleName` in camelCase (NOT `aggregateName`) — every call below passes
    // moduleName: 'user', so the seeded key must match literally: 'userRolesRequired'
    // (matches property-mappers.ts buildFieldSchemaEntries's derivation for the SAME
    // moduleName, keeping the two sides of the contract in lockstep).
    const requiredM2mProperties: Property[] = [
      {
        name: 'roles',
        nullable: false,
        relationship: {
          aggregateName: 'IamRole',
          avoidConstraint: false,
          field: '',
          modulePath: 'iam/role',
          singularName: 'role',
          type: 'many-to-many',
        },
        type: 'relationship',
      },
    ];

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('seeds the English default under the top-level "error" object', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'user', 'users').generateFrontTranslations(
        requiredM2mProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const errors = json.error as Record<string, string>;
      expect(errors.userRolesRequired).to.equal(
        'The user must have at least one role assigned.',
      );
    });

    it('seeds the Spanish default under the top-level "error" object', async () => {
      writeI18n(sandbox.i18nDir, 'es', {});

      await makeCodeWriter(sandbox.srcDir, 'user', 'users').generateFrontTranslations(
        requiredM2mProperties,
        'es',
      );

      const json = readI18n(sandbox.i18nDir, 'es');
      const errors = json.error as Record<string, string>;
      expect(errors.userRolesRequired).to.equal(
        'El/La user debe tener al menos un role asignado.',
      );
    });

    it('does not overwrite a previously-edited error message (idempotent)', async () => {
      writeI18n(sandbox.i18nDir, 'en', {
        error: { userRolesRequired: 'Custom required-roles message.' },
      });

      await makeCodeWriter(sandbox.srcDir, 'user', 'users').generateFrontTranslations(
        requiredM2mProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const errors = json.error as Record<string, string>;
      expect(errors.userRolesRequired).to.equal(
        'Custom required-roles message.',
      );
    });

    it('does NOT seed an error key for an optional (nullable: true) many-to-many', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      const optionalM2mProperties: Property[] = [
        {
          ...requiredM2mProperties[0],
          nullable: true,
        },
      ];

      await makeCodeWriter(sandbox.srcDir, 'user', 'users').generateFrontTranslations(
        optionalM2mProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      expect(json.error).to.be.undefined;
    });

    it('preserves other previously-seeded error keys when adding a new one', async () => {
      writeI18n(sandbox.i18nDir, 'en', {
        error: { SomeOtherKeyRequired: 'Some other message.' },
      });

      await makeCodeWriter(sandbox.srcDir, 'user', 'users').generateFrontTranslations(
        requiredM2mProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const errors = json.error as Record<string, string>;
      expect(errors.SomeOtherKeyRequired).to.equal('Some other message.');
      expect(errors.userRolesRequired).to.equal(
        'The user must have at least one role assigned.',
      );
    });
  });

  describe('group title key seeding', () => {
    let sandbox: Sandbox;

    const groupedProperties: Property[] = [
      {
        name: 'firstName',
        type: 'varchar',
        widget: { group: 'identification', property: {} as never, type: 'select' },
      },
      {
        name: 'lastName',
        type: 'varchar',
        widget: { group: 'identification', property: {} as never, type: 'select' },
      },
      {
        name: 'email',
        type: 'varchar',
        widget: { group: 'contact', property: {} as never, type: 'select' },
      },
    ];

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('seeds a PascalCase-default key for each distinct widget.group across the module', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        groupedProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.customer as Record<string, string>;
      expect(sub.Identification).to.equal('Identification');
      expect(sub.Contact).to.equal('Contact');
    });

    it('does NOT overwrite an already-localized group-title key (idempotent)', async () => {
      writeI18n(sandbox.i18nDir, 'en', {
        customer: { Identification: 'Datos personales (custom)' },
      });

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        groupedProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.customer as Record<string, string>;
      expect(sub.Identification).to.equal('Datos personales (custom)');
      // Sibling group must still be seeded normally.
      expect(sub.Contact).to.equal('Contact');
    });

    it('leaves the field label intact when a group is named after a field, and warns', async () => {
      // Pre-localized field label: an overwrite must be visible. Seeding an EMPTY
      // file would not prove anything — the group default and the field-label
      // default are the same string.
      writeI18n(sandbox.i18nDir, 'en', { customer: { Address: 'Dirección' } });

      // 'address' is both a plain field (→ field-label key 'Address') AND the
      // widget.group of a different field (→ would-be group-title key 'Address').
      const collisionProperties: Property[] = [
        { name: 'address', type: 'varchar' },
        {
          name: 'billingAddress',
          type: 'varchar',
          widget: { group: 'address', property: {} as never, type: 'select' },
        },
      ];

      const originalWarn = console.warn;
      const warnings: unknown[][] = [];
      console.warn = (...args: unknown[]) => {
        warnings.push(args);
      };

      try {
        await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
          collisionProperties,
          'en',
        );
      } finally {
        console.warn = originalWarn;
      }

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.customer as Record<string, string>;
      // The hand-written field label survives — exactly as if the group were never seeded.
      expect(sub.Address).to.equal('Dirección');
      expect(warnings.length).to.be.greaterThan(0);
      expect(
        warnings.some(
          (args) =>
            String(args[0]).includes('address') && String(args[0]).includes('customer'),
        ),
      ).to.be.true;
    });

    it('does NOT clobber a module-level key when a group is named after one', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      // 'title' is not a property, so the field-label guard never sees it, but
      // PascalCase('title') is the module heading key seeded further down.
      const moduleKeyProperties: Property[] = [
        {
          name: 'name',
          type: 'varchar',
          widget: { group: 'title', property: {} as never, type: 'select' },
        },
      ];

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        moduleKeyProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.customer as Record<string, string>;
      // The list-page heading keeps the plural module name, not the group default.
      expect(sub.Title).to.equal('Customers');
    });

    it('does NOT produce a spurious key for properties with no widget.group', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      const noGroupProperties: Property[] = [{ name: 'name', type: 'varchar' }];

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        noGroupProperties,
        'en',
      );

      const json = readI18n(sandbox.i18nDir, 'en');
      const sub = json.customer as Record<string, string>;
      const sentinelKey = toPascalCase('__no_group__');
      expect(sub[sentinelKey]).to.be.undefined;
      expect(Object.keys(sub)).to.deep.equal(['Name', 'Title', 'Customer', 'CustomerDetails', 'CustomerDetailsDescription', 'NoCustomersFound']);
    });
  });

  describe('widget.hint key seeding', () => {
    let sandbox: Sandbox;

    const withExample = hinted('service', {
      example: 'API_BUSINESS_PARTNER',
      text: 'SAP OData service.',
    });
    const textOnly = hinted('pageSize', { text: 'Records per request.' });

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('seeds <Field>Hint, <Field>Example and Example verbatim in en and es', async () => {
      const writer = makeCodeWriter(sandbox.srcDir, 'customer', 'customers');
      for (const lang of ['en', 'es']) {
        writeI18n(sandbox.i18nDir, lang, {});
        // eslint-disable-next-line no-await-in-loop
        await writer.generateFrontTranslations([withExample], lang);

        const sub = readI18n(sandbox.i18nDir, lang).customer as Record<string, string>;
        expect(sub.ServiceHint).to.equal('SAP OData service.');
        expect(sub.ServiceExample).to.equal('API_BUSINESS_PARTNER');
        expect(sub.Example).to.equal('Example');
      }
    });

    it('seeds only <Field>Hint for a text-only hint', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        [textOnly],
        'en',
      );

      const sub = readI18n(sandbox.i18nDir, 'en').customer as Record<string, string>;
      expect(sub.PageSizeHint).to.equal('Records per request.');
      expect(sub).to.not.have.property('PageSizeExample');
      expect(sub).to.not.have.property('Example');
    });

    it('seeds the module Example key once when only one of several hints has an example', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        [textOnly, withExample],
        'en',
      );

      const sub = readI18n(sandbox.i18nDir, 'en').customer as Record<string, string>;
      expect(sub.Example).to.equal('Example');
      expect(sub.PageSizeHint).to.equal('Records per request.');
      expect(sub).to.not.have.property('PageSizeExample');
    });

    it('keeps existing hint and Example values when the YAML text changes', async () => {
      writeI18n(sandbox.i18nDir, 'es', {
        customer: { Example: 'Ejemplo', ServiceHint: 'Servicio OData de SAP.' },
      });
      const changed = hinted('service', { example: 'NEW', text: 'Changed text.' });

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        [changed],
        'es',
      );

      const sub = readI18n(sandbox.i18nDir, 'es').customer as Record<string, string>;
      expect(sub.ServiceHint).to.equal('Servicio OData de SAP.');
      expect(sub.Example).to.equal('Ejemplo');
      expect(sub.ServiceExample).to.equal('NEW');
    });

    it('seeds the keys of a many-to-many hint under <Singular>Ids, as the form renders them', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});
      const tags = {
        name: 'tags',
        relationship: { singularName: 'tag', type: 'many-to-many' },
        type: 'relationship',
        widget: {
          hint: { example: 'billing', text: 'Tags of the record.' },
          property: {} as never,
          type: undefined as never,
        },
      } as unknown as Property;

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        [tags],
        'en',
      );

      const sub = readI18n(sandbox.i18nDir, 'en').customer as Record<string, string>;
      expect(sub.TagIdsHint).to.equal('Tags of the record.');
      expect(sub.TagIdsExample).to.equal('billing');
      expect(sub).to.not.have.property('TagsHint');
      expect(sub).to.not.have.property('TagsExample');
    });

    it('seeds no hint key for a property without a hint', async () => {
      writeI18n(sandbox.i18nDir, 'en', {});

      await makeCodeWriter(sandbox.srcDir, 'customer', 'customers').generateFrontTranslations(
        [{ name: 'name', type: 'varchar' }],
        'en',
      );

      const keys = Object.keys(readI18n(sandbox.i18nDir, 'en').customer as object);
      expect(keys.filter((key) => /Hint$|Example$/.test(key))).to.deep.equal([]);
    });
  });
});
