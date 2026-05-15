/**
 * Required-marker emission tests.
 *
 * Covers the centralized `partials/form/field-label.eta` and a smoke check
 * per partial family (Family A — label-bearing partials; Family B —
 * placeholder-driven Aurora wrappers).
 *
 * Predicate under test (mirrors `property-validators.ts::getValidators`):
 *   property.nullable === false && property.type !== 'boolean'
 */

import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import { render } from '../../../src/generator/engine/template-engine.js';

const REQUIRED_VARCHAR: Property = {
  length: 120,
  name: 'name',
  nullable: false,
  type: 'varchar',
};

const OPTIONAL_VARCHAR: Property = {
  length: 120,
  name: 'nickname',
  nullable: true,
  type: 'varchar',
};

const REQUIRED_BOOLEAN: Property = {
  name: 'isActive',
  nullable: false,
  type: 'boolean',
};

/**
 * Minimal context that the `field-label.eta` partial expects. Field/relationship
 * partials augment `it` with these keys via `form-body.eta::fieldCtx` before
 * calling `include('/partials/form/field-label', it)` — we mirror that shape.
 */
function labelCtx(property: Property): Record<string, unknown> {
  return {
    propCamel: property.name,
    property,
    propLabel: `iam.user.${property.name.charAt(0).toUpperCase()}${property.name.slice(1)}`,
  };
}

describe('frontend codegen — required-marker on form fields', () => {
  describe('partials/form/field-label.eta (centralized partial)', () => {
    it('appends a styled asterisk span when the property is required and non-boolean', () => {
      const out = render('partials/form/field-label.eta', labelCtx(REQUIRED_VARCHAR));

      expect(out).to.include(
        '<span aria-hidden="true" class="text-muted-foreground/70 text-xs align-top ml-0.5">*</span>',
      );
      expect(out).to.include("{{ t('iam.user.Name') }}");
      expect(out).to.match(/<label[^>]*hlmLabel/);
    });

    it('does NOT append the asterisk when the property is nullable', () => {
      const out = render('partials/form/field-label.eta', labelCtx(OPTIONAL_VARCHAR));

      expect(out).to.not.include('aria-hidden="true"');
      expect(out).to.not.include('text-muted-foreground/70');
      expect(out).to.include("{{ t('iam.user.Nickname') }}");
    });

    it('does NOT append the asterisk for boolean properties even when non-nullable', () => {
      const out = render('partials/form/field-label.eta', labelCtx(REQUIRED_BOOLEAN));

      expect(out).to.not.include('aria-hidden="true"');
      expect(out).to.not.include('>*<');
    });
  });

  describe('Family A — label-bearing field partials', () => {
    it('varchar-field.eta on a required property: label has asterisk + input has aria-required', () => {
      const out = render('partials/fields/varchar-field.eta', {
        ...labelCtx(REQUIRED_VARCHAR),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.include('aria-hidden="true"');
      expect(out).to.match(/<input[\s\S]*aria-required="true"/);
    });

    it('varchar-field.eta on an optional property: no asterisk, no aria-required', () => {
      const out = render('partials/fields/varchar-field.eta', {
        ...labelCtx(OPTIONAL_VARCHAR),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.not.include('aria-hidden="true"');
      expect(out).to.not.include('aria-required="true"');
    });

    it('boolean-field.eta never emits the asterisk or aria-required', () => {
      const out = render('partials/fields/boolean-field.eta', {
        ...labelCtx(REQUIRED_BOOLEAN),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.not.include('aria-hidden="true"');
      expect(out).to.not.include('aria-required="true"');
      expect(out).to.not.include('>*<');
    });
  });

  describe('Aurora wrapper relationship partials — single-family approach', () => {
    const REQUIRED_FK: Property = {
      name: 'roleId',
      nullable: false,
      relationship: { aggregateName: 'Role', type: 'many-to-one' } as Property['relationship'],
      type: 'id',
      widget: { type: 'search-select' } as Property['widget'],
    };
    const OPTIONAL_FK: Property = {
      name: 'roleId',
      nullable: true,
      relationship: { aggregateName: 'Role', type: 'many-to-one' } as Property['relationship'],
      type: 'id',
      widget: { type: 'search-select' } as Property['widget'],
    };

    it('search-select.eta required FK: wrapped in <hlm-field> with asterisk label, generic placeholder, inputId, aria-required', () => {
      const out = render('partials/relationships/search-select.eta', {
        ...labelCtx(REQUIRED_FK),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.match(/<hlm-field[\s\S]*<\/hlm-field>/);
      expect(out).to.include('aria-hidden="true"');
      expect(out).to.include("[placeholder]=\"t('Select')\"");
      expect(out).to.not.include("t('iam.user.RoleId')\"");
      expect(out).to.include('[inputId]="\'roleId\'"');
      expect(out).to.match(/<au-search-select[\s\S]*aria-required="true"/);
    });

    it('search-select.eta optional FK: wrapped in <hlm-field> without asterisk; still binds inputId; no aria-required', () => {
      const out = render('partials/relationships/search-select.eta', {
        ...labelCtx(OPTIONAL_FK),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.match(/<hlm-field[\s\S]*<\/hlm-field>/);
      expect(out).to.not.include('aria-hidden="true"');
      expect(out).to.include('[inputId]="\'roleId\'"');
      expect(out).to.include("[placeholder]=\"t('Select')\"");
      expect(out).to.not.include('aria-required="true"');
      expect(out).to.not.include("+ ' *'");
    });

    it('grid-select-element.eta required FK: wrapped, asterisk label, generic placeholder, dialogTitle keeps the field name, inputId bound', () => {
      const out = render('partials/relationships/grid-select-element.eta', {
        ...labelCtx(REQUIRED_FK),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.match(/<hlm-field[\s\S]*<\/hlm-field>/);
      expect(out).to.include('aria-hidden="true"');
      expect(out).to.include("[placeholder]=\"t('Select')\"");
      expect(out).to.include("[dialogTitle]=\"t('iam.user.RoleId')\"");
      expect(out).to.include('[inputId]="\'roleId\'"');
      expect(out).to.match(/<aurora-grid-select-element[\s\S]*aria-required="true"/);
    });
  });
});
