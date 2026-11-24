/**
 * Required-marker emission tests.
 *
 * Covers the centralized `partials/form/field-label.eta` and a smoke check
 * per partial family (Family A — label-bearing partials; Family B —
 * placeholder-driven Aurora wrappers).
 *
 * Predicate under test (mirrors `property-validators.ts::getValidators`):
 *   property.nullable === false && property.type !== 'boolean' && !property.readOnly
 *
 * The `!property.readOnly` term was added by non-editable-field-codegen (spelling
 * renamed by add-create-only-property-semantics): a readOnly property never reaches
 * the form (filtered out upstream), but the predicate carries the term anyway so it
 * cannot silently drift from the validator. Coverage note: of the 11 partials that
 * emit `aria-required`, only `enum-field.eta` carries the `!readOnly` term today — the other 10
 * (`number-field.eta`, `text-field.eta`, `varchar-field.eta` and the 7
 * relationship partials) do not yet; tracked as a follow-up in `tasks.md`
 * §10.6 rather than assumed fixed here. See design.md D1/D2 and the
 * `frontend-module-generator` spec's "Required-marker predicate mirrors the
 * validator predicate" requirement.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Property } from '../../../src/generator/domain/model.js';

import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function makeFk(
  widgetType:
    | 'async-multiple-search-select'
    | 'async-search-select'
    | 'multiple-search-select'
    | 'search-select',
  modulePath: string,
  aggregateName: string,
): Property {
  return {
    name: 'targetId',
    nullable: true,
    relationship: {
      aggregateName,
      field: 'target',
      modulePath,
      type: 'many-to-one',
    } as Property['relationship'],
    type: 'id',
    widget: { type: widgetType } as Property['widget'],
  };
}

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

const REQUIRED_READONLY_VARCHAR: Property = {
  length: 36,
  name: 'code',
  nullable: false,
  readOnly: true,
  type: 'varchar',
};

const REQUIRED_READONLY_ENUM: Property = {
  enumOptions: ['PENDING', 'DONE'],
  name: 'status',
  nullable: false,
  readOnly: true,
  type: 'enum',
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
        '<span aria-hidden="true" class="text-muted-foreground/70 align-top text-xs">*</span>',
      );
      expect(out).to.include("{{ t('iam.user.Name') }}");
      expect(out).to.match(/<label[^>]*hlmFieldLabel/);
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

    it('does NOT append the asterisk for a readonly property even when non-nullable (non-editable-field-codegen)', () => {
      const out = render('partials/form/field-label.eta', labelCtx(REQUIRED_READONLY_VARCHAR));

      expect(out).to.not.include('aria-hidden="true"');
      expect(out).to.not.include('>*<');
      expect(out).to.include("{{ t('iam.user.Code') }}");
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

  describe('partials/fields/enum-field.eta — readonly omits aria-required (non-editable-field-codegen)', () => {
    it('emits aria-required="true" on the single-value trigger for a required, non-readonly enum', () => {
      const REQUIRED_ENUM: Property = {
        enumOptions: ['PENDING', 'DONE'],
        name: 'status',
        nullable: false,
        type: 'enum',
      };
      const out = render('partials/fields/enum-field.eta', {
        ...labelCtx(REQUIRED_ENUM),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.match(/<hlm-select-trigger[\s\S]*aria-required="true"/);
      expect(out).to.include('aria-hidden="true"');
    });

    it('does NOT emit aria-required nor the asterisk for a required BUT readonly enum', () => {
      const out = render('partials/fields/enum-field.eta', {
        ...labelCtx(REQUIRED_READONLY_ENUM),
        colSpan: 'col-span-12 md:col-span-6',
      });

      expect(out).to.not.include('aria-required="true"');
      expect(out).to.not.include('aria-hidden="true"');
      expect(out).to.not.include('>*<');
    });
  });

  describe('Aurora wrapper relationship partials — single-family approach', () => {
    // The search-select-family partials call
    // `it.crossSchema.getTargetDisplayFieldTemplate(modulePath)`, which loads
    // the target schema from `<cwd>/blueprint/<bc>/<mod>.module.yaml`. We point
    // `modulePath` at the fixture `o-auth/refresh-token` (which declares
    // `front.displayField: token`) and chdir into FIXTURES_DIR via
    // `withFixturesCwd`. The `grid-select-element.eta` partial does NOT do a
    // cross-schema lookup, so its test does not need the chdir.
    const REQUIRED_FK: Property = {
      name: 'roleId',
      nullable: false,
      relationship: {
        aggregateName: 'OAuthRefreshToken',
        field: 'role',
        modulePath: 'o-auth/refresh-token',
        type: 'many-to-one',
      } as Property['relationship'],
      type: 'id',
      widget: { type: 'search-select' } as Property['widget'],
    };
    const OPTIONAL_FK: Property = {
      name: 'roleId',
      nullable: true,
      relationship: {
        aggregateName: 'OAuthRefreshToken',
        field: 'role',
        modulePath: 'o-auth/refresh-token',
        type: 'many-to-one',
      } as Property['relationship'],
      type: 'id',
      widget: { type: 'search-select' } as Property['widget'],
    };

    it('search-select.eta required FK: wrapped in <hlm-field> with asterisk label, generic placeholder, inputId, aria-required', () => {
      const out = withFixturesCwd(() =>
        render('partials/relationships/search-select.eta', {
          ...labelCtx(REQUIRED_FK),
          colSpan: 'col-span-12 md:col-span-6',
        }),
      );

      expect(out).to.match(/<hlm-field[\s\S]*<\/hlm-field>/);
      expect(out).to.include('aria-hidden="true"');
      expect(out).to.include("[placeholder]=\"t('Select')\"");
      expect(out).to.not.include("t('iam.user.RoleId')\"");
      expect(out).to.include('[inputId]="\'roleId\'"');
      expect(out).to.match(/<au-search-select[\s\S]*aria-required="true"/);
    });

    it('search-select.eta optional FK: wrapped in <hlm-field> without asterisk; still binds inputId; no aria-required', () => {
      const out = withFixturesCwd(() =>
        render('partials/relationships/search-select.eta', {
          ...labelCtx(OPTIONAL_FK),
          colSpan: 'col-span-12 md:col-span-6',
        }),
      );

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

  describe('Aurora search-select-family partials — ToOptionsPipe binding', () => {
    it('search-select.eta emits ToOptionsPipe binding with identifier-shape displayField wrapped in braces', () => {
      // `o-auth/refresh-token` fixture declares `front.displayField: token`
      // (identifier shape). The helper wraps it as `{token}` for the pipe.
      const out = withFixturesCwd(() =>
        render('partials/relationships/search-select.eta', {
          ...labelCtx(makeFk('search-select', 'o-auth/refresh-token', 'OAuthRefreshToken')),
          colSpan: 'col-span-12',
        }),
      );

      expect(out).to.include("[options]=\"targetOptions() | toOptions:'{token}'\"");
      expect(out).to.not.include('AsOptions');
    });

    it('multiple-search-select.eta emits ToOptionsPipe binding', () => {
      const out = withFixturesCwd(() =>
        render('partials/relationships/multiple-search-select.eta', {
          ...labelCtx(makeFk('multiple-search-select', 'o-auth/refresh-token', 'OAuthRefreshToken')),
          colSpan: 'col-span-12',
        }),
      );

      expect(out).to.include("[options]=\"targetOptions() | toOptions:'{token}'\"");
    });

    it('async-search-select.eta emits ToOptionsPipe binding', () => {
      const out = withFixturesCwd(() =>
        render('partials/relationships/async-search-select.eta', {
          ...labelCtx(makeFk('async-search-select', 'o-auth/refresh-token', 'OAuthRefreshToken')),
          colSpan: 'col-span-12',
        }),
      );

      expect(out).to.include("[options]=\"targetOptions() | toOptions:'{token}'\"");
    });

    it('async-multiple-search-select.eta emits ToOptionsPipe binding', () => {
      const out = withFixturesCwd(() =>
        render('partials/relationships/async-multiple-search-select.eta', {
          ...labelCtx(makeFk('async-multiple-search-select', 'o-auth/refresh-token', 'OAuthRefreshToken')),
          colSpan: 'col-span-12',
        }),
      );

      expect(out).to.include("[options]=\"targetOptions() | toOptions:'{token}'\"");
    });

    it('search-select.eta emits ToOptionsPipe with template-shape displayField verbatim', () => {
      // `iam/permission` fixture declares `front.displayField: '{code} - {name}'`
      // (template shape). The helper passes it through verbatim.
      const out = withFixturesCwd(() =>
        render('partials/relationships/search-select.eta', {
          ...labelCtx(makeFk('search-select', 'iam/permission', 'IamPermission')),
          colSpan: 'col-span-12',
        }),
      );

      expect(out).to.include("[options]=\"targetOptions() | toOptions:'{code} - {name}'\"");
    });
  });
});
