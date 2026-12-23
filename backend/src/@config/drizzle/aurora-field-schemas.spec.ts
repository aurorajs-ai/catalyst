/**
 * guard-masked-properties-in-query-dsl, task 7.1 — mirrors the count-invariant pattern of
 * `aurora-drizzle-schema.spec.ts`. Two invariants:
 *
 *  1. COVERAGE — the map registers EVERY aggregate, not only the ones declaring a masked property.
 *     That is the whole point of the map: the guard follows a relation edge through the PARENT's
 *     schema, so an unregistered parent leaves every masked child behind it queryable.
 *  2. INVENTORY — the four aggregates that DO declare a masked property still resolve to a schema
 *     declaring the expected property names, decided by the framework's own `isMaskedPropertyType`
 *     rather than by a second hand-written copy of the type list or of the predicate.
 *
 * `scripts/contracts/masked-property-guard.test.ts` (task 9) owns the general completeness check
 * against the repositories on disk; this spec pins the CONCRETE inventory for this repository.
 */
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/index.js';
import { IamUserFieldSchema } from '@app/iam/user/index.js';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/index.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/index.js';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/index.js';
import { FieldSchema, isMaskedPropertyType } from '@aurorajs.dev/core-back';

import { auroraFieldSchemas } from './aurora-field-schemas.js';

/** Scalar (non-relation) entries whose declared type is masked, by declaration order. */
function maskedNames(schema: FieldSchema[]): string[] {
  return schema
    .filter((field) => field.type !== 'relation')
    .filter((field) => isMaskedPropertyType(field.type))
    .map((field) => field.name);
}

describe('auroraFieldSchemas', () => {
  it('registers every aggregate the application exposes, not only the ones declaring a masked property', () => {
    // 104 registry entries. Additions over time (not exhaustive, so no running total is kept here):
    // BusinessPartnerPortalLegalEntity (T-129) +
    // the 3 T-180 administrative-area aggregates + the 2 T-163 fixture aggregates
    // (FixtureCustomFieldParent and FixtureCustomFieldChild) + the 2 T-163
    // `hasCustomFields` satellites (FixtureCustomFieldParentCustomFieldValue and
    // FixtureCustomFieldChildCustomFieldValue — each has its OWN FieldSchema export, target of the
    // parent's `customFieldValues` relation entry, and its OWN repository `aggregateName`) +
    // BusinessPartnerPortalBusinessPartnerLegalEntity (T-131, the business-partner<->legal-entity
    // m2m pivot) + BusinessPartnerPortalLegalEntityContact (T-130, the legal-entity contact
    // subscribed to notification types) + FiscalTaxGroup, FiscalTax, FiscalPosition,
    // FiscalTaxPosition (add-fiscal-bounded-context, the fiscal catalog) + the 6 state-machine
    // aggregates of `automation` (AutomationStateMachineMachine, Category, State, Transition,
    // TransitionRole, History — add-configurable-state-machine) + FixtureStatefulItem (its consumer)
    // + BusinessPartnerPortalPurchaseInvoicePositionTax (T-126, the taxes read on an invoice line) +
    // BusinessPartnerPortalPurchaseInvoiceTaxBreakdown (T-127, the tax table of an invoice) +
    // OAuthSession (T-227, the server-side state of the hub session cookie) + the
    // 7 rules-engine aggregates of `automation` (AutomationRulesEngineEntity, Field, Operator,
    // ActionType, Rule, Condition, Action — add-rules-engine) + BusinessPartnerPortalPurchaseInvoiceTrace (T-144, the trace of an invoice) + the 4 decision-table
    // aggregates of `automation` (AutomationRulesEngineDefinition, Column, Row, Cell —
    // add-rules-engine-decision-tables) + SapIntegrationSapPullSource and SapIntegrationSapPullRecord
    // (T-156, the delta pull path) + the 2 T-165 `hasCustomFields` satellites of the purchase invoice
    // (BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue and
    // BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue) + the 4 extraction
    // aggregates (BusinessPartnerPortalExtractionField, BusinessPartnerPortalExtractionTemplateField,
    // BusinessPartnerPortalLegalEntityExtractionField, BusinessPartnerPortalPartnerExtractionField —
    // T-274/T-275, the extraction field catalog) + the T-168 `hasCustomFields` satellite of the legal
    // entity (BusinessPartnerPortalLegalEntityCustomFieldValue, the SFTP archive settings) +
    // ToolsMailbox (the mailbox catalog of `tools`) + ToolsFileStorage (the file storage catalog of
    // `tools`) + QueueManagerQueueLoadSnapshot (the load
    // measurement rows of `queue-manager`) + ToolsTableView (the saved list views of `tools`) +
    // the 11 fixture relation-widget aggregates (2 catalogs, 2 hosts, 7 pivots) +
    // AutomationRulesEngineDecision (T-467, the recorded decisions of the rules engine) +
    // AuditingDataChange (the data-change audit log) + OAuthBrowserSession (T-524, the server-side
    // session of a browser application).
    // `CommonCountryI18n` and `FixtureCustomFieldParentI18n` are the only repositories with no
    // field schema of their own (the CLI folds i18n columns into the parent's schema), so neither
    // can be registered — the contract test pins them as the reviewed exceptions.
    expect(Object.keys(auroraFieldSchemas)).toHaveLength(121);
  });

  it('registers aggregates that declare NO masked property but are parents on a path to one', () => {
    // Each of these was an exploited bypass while only the declaring four were registered:
    // a read on the parent reached the masked child through a relation the guard never walked.
    for (const parent of [
      'OAuthCredential',
      'IamAccount',
      'OAuthClient',
      'HubApp',
      // Reaches the masked secrets of ToolsMailbox through its `mailbox` relation, and the masked
      // secret of ToolsFileStorage through its `archiveFileStorage` relation.
      'BusinessPartnerPortalLegalEntity',
      'OAuthApplicationClient',
    ]) {
      expect(auroraFieldSchemas[parent]).toBeDefined();
      expect(maskedNames(auroraFieldSchemas[parent])).toEqual([]);
    }
  });

  it('registers IamUser with its credential, two-factor and rememberToken columns masked', () => {
    expect(auroraFieldSchemas.IamUser).toBe(IamUserFieldSchema);
    expect(maskedNames(auroraFieldSchemas.IamUser)).toEqual([
      'password',
      'twoFactorAuthenticationSecret',
      'twoFactorAuthenticationRecoveryCodes',
      'twoFactorAuthenticationChallengeHash',
      'rememberToken',
    ]);
  });

  it('registers OAuthApplication with secret masked', () => {
    expect(auroraFieldSchemas.OAuthApplication).toBe(OAuthApplicationFieldSchema);
    expect(maskedNames(auroraFieldSchemas.OAuthApplication)).toEqual(['secret']);
  });

  it('registers OAuthAccessToken with no masked property: the token value is never stored', () => {
    expect(auroraFieldSchemas.OAuthAccessToken).toBe(OAuthAccessTokenFieldSchema);
    expect(maskedNames(auroraFieldSchemas.OAuthAccessToken)).toEqual([]);
  });

  it('registers OAuthRefreshToken with no masked property: only its SHA-256 digest is stored', () => {
    expect(auroraFieldSchemas.OAuthRefreshToken).toBe(OAuthRefreshTokenFieldSchema);
    expect(maskedNames(auroraFieldSchemas.OAuthRefreshToken)).toEqual([]);
  });

  it('registers BusinessPartnerPortalLegalEntity with no masked property: the secrets live on the related ToolsMailbox and ToolsFileStorage', () => {
    expect(auroraFieldSchemas.BusinessPartnerPortalLegalEntity).toBe(
      BusinessPartnerPortalLegalEntityFieldSchema,
    );
    expect(maskedNames(auroraFieldSchemas.BusinessPartnerPortalLegalEntity)).toEqual([]);

    const mailbox = BusinessPartnerPortalLegalEntityFieldSchema.find(
      (field) => field.name === 'mailbox',
    );
    expect(mailbox).toMatchObject({ type: 'relation', cardinality: 'one' });
    expect((mailbox as Extract<FieldSchema, { type: 'relation' }>).target()).toBe(
      auroraFieldSchemas.ToolsMailbox,
    );

    const archiveFileStorage = BusinessPartnerPortalLegalEntityFieldSchema.find(
      (field) => field.name === 'archiveFileStorage',
    );
    expect(archiveFileStorage).toMatchObject({ type: 'relation', cardinality: 'one' });
    expect((archiveFileStorage as Extract<FieldSchema, { type: 'relation' }>).target()).toBe(
      auroraFieldSchemas.ToolsFileStorage,
    );
    expect(auroraFieldSchemas.ToolsFileStorage).toBeDefined();
  });

  it('exactly eleven aggregates declare a masked property of their own', () => {
    const declaring = Object.entries(auroraFieldSchemas)
      .filter(([, schema]) => maskedNames(schema).length > 0)
      .map(([name]) => name)
      .sort();

    expect(declaring).toEqual([
      'BusinessPartnerPortalLegalEntityCustomFieldValue',
      // The bank details of a payment method are `encrypted`.
      'BusinessPartnerPortalPartnerPaymentMethod',
      'BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue',
      'BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue',
      // `hasCustomFields` satellites: `valueEncrypted` holds the value of an encrypted custom field.
      'FixtureCustomFieldChildCustomFieldValue',
      'FixtureCustomFieldParentCustomFieldValue',
      'IamUser',
      'OAuthApplication',
      // The token pairs of a browser session are `encrypted`.
      'OAuthBrowserSession',
      // The file storage catalog: the connection secret is `encrypted`.
      'ToolsFileStorage',
      // The mailbox catalog: both direction secrets are `encrypted`.
      'ToolsMailbox',
    ]);
  });
});
