import { isSaveDisabled, resolveCustomFieldSubmission } from './tag-custom-field-save-gate';

describe('isSaveDisabled', () => {
  const base = {
    mode: 'edit' as const,
    entityInvalid: false,
    entityDirty: true,
    customFieldsValid: true,
    customFieldsDirty: false,
    customFieldCatalogLoading: false,
    saving: false,
  };

  it('is disabled when the entity form is invalid', () => {
    expect(isSaveDisabled({ ...base, entityInvalid: true })).toBe(true);
  });

  it('EDIT: is enabled when the entity is valid and dirty even if custom fields are INVALID (contract #3)', () => {
    // A legacy Tag with a required custom field added after creation (its stored value now
    // invalid) must stay editable/renameable — EDIT never gates the entity save on cf validity.
    expect(isSaveDisabled({ ...base, mode: 'edit', customFieldsValid: false })).toBe(false);
  });

  it('CREATE: is DISABLED when custom fields are invalid, even with a valid dirty entity (contract #3)', () => {
    // A brand-new tag must not be created with a required custom field left empty.
    expect(isSaveDisabled({ ...base, mode: 'new', customFieldsValid: false })).toBe(true);
  });

  it('CREATE: is enabled once the entity is valid+dirty AND custom fields are valid', () => {
    expect(isSaveDisabled({ ...base, mode: 'new', customFieldsValid: true })).toBe(false);
  });

  it('is disabled while the custom-field catalog is still loading (finding #4), in both modes', () => {
    expect(isSaveDisabled({ ...base, mode: 'new', customFieldCatalogLoading: true })).toBe(true);
    expect(isSaveDisabled({ ...base, mode: 'edit', customFieldCatalogLoading: true })).toBe(true);
  });

  it('is disabled while a save is already in flight', () => {
    expect(isSaveDisabled({ ...base, saving: true })).toBe(true);
  });

  it('is disabled when neither the entity nor the custom fields changed', () => {
    expect(isSaveDisabled({ ...base, entityDirty: false, customFieldsDirty: false })).toBe(true);
  });

  it('EDIT: is enabled when only the custom fields changed', () => {
    expect(
      isSaveDisabled({ ...base, mode: 'edit', entityDirty: false, customFieldsDirty: true }),
    ).toBe(false);
  });
});

describe('resolveCustomFieldSubmission', () => {
  it('skips when the entity has no associated custom-field groups, regardless of validity (finding #8)', () => {
    expect(resolveCustomFieldSubmission({ hasGroups: false, valid: false })).toBe('skip');
    expect(resolveCustomFieldSubmission({ hasGroups: false, valid: true })).toBe('skip');
  });

  it('blocks the submission (without undoing the already-saved entity) when values are invalid', () => {
    expect(resolveCustomFieldSubmission({ hasGroups: true, valid: false })).toBe('blocked');
  });

  it('submits when the entity has groups and the captured values are valid', () => {
    expect(resolveCustomFieldSubmission({ hasGroups: true, valid: true })).toBe('submit');
  });
});
