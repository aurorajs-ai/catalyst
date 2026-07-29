import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import { replaceFilename } from '../../../src/generator/engine/filename-resolver.js';

describe('file-manager', () => {
  describe('replaceFilename', () => {
    it('replaces __bounded_context_name__ and __module_name__ with kebab-case', () => {
      const result = replaceFilename(
        '__bounded_context_name__-create-__module_name__.dto.ts.eta',
        { boundedContextName: 'oAuth', moduleName: 'client' },
      );
      expect(result).to.equal('o-auth-create-client.dto.ts');
    });

    it('replaces __module_names__ placeholder', () => {
      const result = replaceFilename(
        '__module_names__.handler.ts.eta',
        { moduleNames: 'clients' },
      );
      expect(result).to.equal('clients.handler.ts');
    });

    it('replaces __property_name__ with kebab-case property name', () => {
      const currentProperty: Property = { name: 'clientId', type: 'id' };
      const result = replaceFilename(
        '__property_name__.value-object.ts.eta',
        { currentProperty },
      );
      expect(result).to.equal('client-id.value-object.ts');
    });

    it('uses singularName + Ids for many-to-many property', () => {
      const currentProperty: Property = {
        name: 'tags',
        relationship: {
          aggregateName: 'Tag',
          avoidConstraint: false,
          field: '',
          modulePath: 'app/tag',
          singularName: 'tag',
          type: 'many-to-many',
        },
        type: 'relationship',
      };
      const result = replaceFilename(
        '__property_name__.value-object.ts.eta',
        { currentProperty },
      );
      expect(result).to.equal('tag-ids.value-object.ts');
    });

    it('applies moduleNamePrefix and moduleNameSuffix', () => {
      const result = replaceFilename(
        '__module_name__.handler.ts.eta',
        { moduleName: 'account', moduleNamePrefix: 'core', moduleNameSuffix: 'i18n' },
      );
      expect(result).to.equal('core-account-i18n.handler.ts');
    });

    it('applies boundedContextPrefix and boundedContextSuffix', () => {
      const result = replaceFilename(
        '__bounded_context_name__.module.ts.eta',
        { boundedContextName: 'iam', boundedContextPrefix: 'app', boundedContextSuffix: 'v2' },
      );
      expect(result).to.equal('app-iam-v2.module.ts');
    });

    it('strips .eta extension', () => {
      const result = replaceFilename('simple.ts.eta', {});
      expect(result).to.equal('simple.ts');
    });

    it('keeps filename without .eta unchanged', () => {
      const result = replaceFilename('simple.ts', {});
      expect(result).to.equal('simple.ts');
    });

    it('throws when __bounded_context_name__ is present but empty', () => {
      expect(() =>
        replaceFilename('__bounded_context_name__.ts', { boundedContextName: '' }),
      ).to.throw('boundedContextName is required');
    });

    it('throws when __module_name__ is present but empty', () => {
      expect(() =>
        replaceFilename('__module_name__.ts', { moduleName: '' }),
      ).to.throw('moduleName is required');
    });

    it('throws when __module_names__ is present but empty', () => {
      expect(() =>
        replaceFilename('__module_names__.ts', { moduleNames: '' }),
      ).to.throw('moduleNames is required');
    });

    it('replaces __property_origin_name__ with kebab-case property name', () => {
      const currentProperty: Property = { name: 'clientSecret', type: 'varchar' };
      const result = replaceFilename(
        '__property_origin_name__.ts.eta',
        { currentProperty },
      );
      expect(result).to.equal('client-secret.ts');
    });

    it('replaces __property_relationship_singular_name__', () => {
      const currentProperty: Property = {
        name: 'permissions',
        relationship: {
          aggregateName: 'Permission',
          avoidConstraint: false,
          field: '',
          modulePath: 'iam/permission',
          singularName: 'permission',
          type: 'many-to-many',
        },
        type: 'relationship',
      };
      const result = replaceFilename(
        '__property_relationship_singular_name__.ts.eta',
        { currentProperty },
      );
      expect(result).to.equal('permission.ts');
    });
  });
});
