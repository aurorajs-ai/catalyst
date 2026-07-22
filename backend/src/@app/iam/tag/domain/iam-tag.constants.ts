/**
 * entityType discriminator (the aggregateName IamTag) used to resolve associated
 * custom_field_group rows via array-contains on `entity_types`
 * (remodel-custom-field-group-association, design.md D2 — replaces the retired
 * custom_field_group_entity pivot).
 *
 * Single source of truth for the 3 consumers that previously each redefined this
 * literal locally: `iam-get-custom-field-values-tag.handler.ts`,
 * `iam-submit-custom-field-values-tag.handler.ts`, and
 * `iam-tag-custom-field-entity.seeder.ts`.
 *
 * LEAF FILE — deliberately imports NOTHING from the project (same posture as
 * `@app/iam/shared/iam-bootstrap.constants.ts`). Import via the `@app/iam/tag/domain`
 * barrel, never the top-level `@app/iam/tag` barrel from those 3 consumers: two of them
 * (the get/submit handlers) are themselves re-exported BY the top-level barrel, so
 * importing it back from inside them closes the same circular-require this module tree
 * already documents in `IamDrizzleTagCustomFieldValueRepository`'s file header
 * (NestJS DI receiving `undefined` for a constructor param at runtime).
 */
export const IAM_TAG_ENTITY_TYPE = 'IamTag';
