import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalCreatePartnerAddressInput,
  BusinessPartnerPortalPartnerAddress,
  BusinessPartnerPortalPartnerAddressTypeEnum,
} from '@api/graphql.js';
import {
  BusinessPartnerPortalCreateBusinessPartnerHandler,
  BusinessPartnerPortalFindBusinessPartnerService,
  BusinessPartnerPortalUpdateBusinessPartnerByIdHandler,
} from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/index.js';
import {
  BusinessPartnerPortalCreatePartnerAddressHandler,
  BusinessPartnerPortalGetPartnerAddressesService,
  BusinessPartnerPortalUpdatePartnerAddressByIdHandler,
} from '@app/business-partner-portal/partner-address/index.js';
import { uuid } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_COUNTRY_READER,
  type IBusinessPartnerPortalCountryReader,
} from '@bridges/business-partner-portal/country/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  parseSapSupplier,
  type SapSupplier,
  type SapSupplierAddress,
} from './business-partner-portal-sap-supplier.parser.js';

const SUPPLIER_TYPE = 'SUPPLIER';

/** The address fields the synchronization owns: SAP overwrites a local edit of any of them. */
type SapOwnedAddressFields = Pick<
  BusinessPartnerPortalCreatePartnerAddressInput,
  | 'externalId'
  | 'type'
  | 'addressLine1'
  | 'city'
  | 'postalCode'
  | 'countryId'
  | 'isPrimary'
  | 'isActive'
>;

type StoredPartnerAddress = Pick<
  BusinessPartnerPortalPartnerAddress,
  'id' | 'externalId' | 'isActive' | 'isPrimary'
> &
  Partial<SapOwnedAddressFields>;

/**
 * Projects the suppliers of SAP S/4 (`A_BusinessPartner`) into the supplier master of the portal:
 * the business partner with its IAM tenant, its company assignment and its default address. One
 * service for both ingestion paths, the event projector and the delta pull.
 *
 * Every write goes through the handlers of the master, so the events that the invoice release
 * listens to are emitted and nothing is persisted around them. The sync writes only the fields it
 * owns and never the portal-owned ones (for instance `purchasesFiscalPositionId`): the update
 * handler computes its delta with `Obj.diffAtomic`, so a key that is not sent is neither written
 * nor cleared. No field is locked, a later SAP change overwrites the local edit of the fields the
 * sync owns. The service never touches the supplier data already copied into invoices.
 *
 * Each call is idempotent: the delta pull repeats records inside its overlap window.
 */
@Injectable()
export class BusinessPartnerPortalSapSupplierProjectionService {
  private readonly logger = new Logger(BusinessPartnerPortalSapSupplierProjectionService.name);

  constructor(
    private readonly findBusinessPartnerService: BusinessPartnerPortalFindBusinessPartnerService,
    private readonly createBusinessPartnerHandler: BusinessPartnerPortalCreateBusinessPartnerHandler,
    private readonly updateBusinessPartnerHandler: BusinessPartnerPortalUpdateBusinessPartnerByIdHandler,
    private readonly getLegalEntitiesService: BusinessPartnerPortalGetLegalEntitiesService,
    private readonly getPartnerAddressesService: BusinessPartnerPortalGetPartnerAddressesService,
    private readonly createPartnerAddressHandler: BusinessPartnerPortalCreatePartnerAddressHandler,
    private readonly updatePartnerAddressHandler: BusinessPartnerPortalUpdatePartnerAddressByIdHandler,
    @Inject(BUSINESS_PARTNER_PORTAL_COUNTRY_READER)
    private readonly countryReader: IBusinessPartnerPortalCountryReader,
  ) {}

  /**
   * Projects one raw `A_BusinessPartner` record. A business partner that is not a supplier is
   * ignored. Fails, writing nothing, when the record cannot be parsed (for instance a navigation
   * that was not expanded).
   */
  async project(raw: unknown): Promise<void> {
    const supplier = parseSapSupplier(raw);
    if (supplier === null) return;

    const legalEntityIds = await this.resolveLegalEntityIds(supplier);
    const businessPartner = await this.upsertBusinessPartner(supplier, legalEntityIds);

    await this.projectAddress(supplier, businessPartner);
  }

  /**
   * Sets inactive the tenant of the supplier that SAP deleted. Never deletes: the supplier keeps
   * its invoices and its history. Nothing happens for a business partner the portal never
   * projected.
   */
  async deactivate(businessPartner: string): Promise<void> {
    const existing = await this.findByExternalId(businessPartner);
    if (existing === null) {
      this.logger.debug(`Business partner ${businessPartner} deleted in SAP is not in the portal`);
      return;
    }

    await this.updateBusinessPartnerHandler.main({
      id: existing.id,
      tenant: this.tenantGroup(existing, { isActive: false }),
    });
  }

  private async findByExternalId(
    businessPartner: string,
  ): Promise<BusinessPartnerPortalBusinessPartner | null> {
    // externalId is indexed but not unique: the oldest row is the one the projection owns.
    const existing = await this.findBusinessPartnerService.main({
      where: { externalId: { eq: businessPartner } },
      relations: { tenant: true },
      order: [{ field: 'rowId', dir: 'asc' }],
    });

    return existing ?? null;
  }

  /** Legal entities whose SAP company code (`externalId`) matches; unknown codes are logged. */
  private async resolveLegalEntityIds(supplier: SapSupplier): Promise<string[]> {
    if (supplier.companyCodes.length === 0) return [];

    const legalEntities = await this.getLegalEntitiesService.main({
      where: { externalId: { in: supplier.companyCodes } },
    });
    const knownCodes = new Set(legalEntities.map(({ externalId }) => externalId));

    for (const code of supplier.companyCodes.filter((candidate) => !knownCodes.has(candidate))) {
      this.logger.warn(
        `Business partner ${supplier.businessPartner}: company code ${code} has no legal entity, so it is ignored`,
      );
    }

    return legalEntities.map(({ id }) => id);
  }

  /**
   * @rule BR-BPP-001 a new supplier gets its child IamTenant in the same transaction as the
   * partner, through the create handler and the IAM provisioning service.
   */
  private async upsertBusinessPartner(
    supplier: SapSupplier,
    legalEntityIds: string[],
  ): Promise<Pick<BusinessPartnerPortalBusinessPartner, 'id' | 'tenantId'>> {
    const existing = await this.findByExternalId(supplier.businessPartner);

    if (existing === null) {
      // The create handler requires the id of the tenant it provisions to come from the caller.
      const tenantId = uuid();

      return this.createBusinessPartnerHandler.main({
        id: uuid(),
        tenantId,
        tenant: { id: tenantId, name: supplier.name, isActive: supplier.isActive },
        externalId: supplier.businessPartner,
        type: [SUPPLIER_TYPE],
        tin: supplier.tin,
        legalEntityIds,
      });
    }

    return this.updateBusinessPartnerHandler.main({
      id: existing.id,
      tenant: this.tenantGroup(existing, { name: supplier.name, isActive: supplier.isActive }),
      type: [...new Set([...existing.type, SUPPLIER_TYPE])],
      tin: supplier.tin,
      legalEntityIds,
    });
  }

  /** The tenant group of an update: the current tenant with the given fields replaced. */
  private tenantGroup(
    businessPartner: BusinessPartnerPortalBusinessPartner,
    changes: { name?: string; isActive: boolean },
  ) {
    const { tenant } = businessPartner;
    if (!tenant) {
      throw new Error(`Business partner ${businessPartner.id} was read without its tenant`);
    }

    return {
      id: businessPartner.tenantId,
      name: changes.name ?? tenant.name,
      code: tenant.code ?? null,
      isActive: changes.isActive,
    };
  }

  private async projectAddress(
    supplier: SapSupplier,
    businessPartner: Pick<BusinessPartnerPortalBusinessPartner, 'id' | 'tenantId'>,
  ): Promise<void> {
    const sapAddress = supplier.defaultAddress;
    if (sapAddress === null) {
      this.logger.warn(
        `Business partner ${supplier.businessPartner}: SAP sends no XXDEFAULT address, the addresses are left as they are`,
      );
      return;
    }

    // Only an address with an externalId comes from SAP; one created by hand never has it.
    const fromSap = (
      (await this.getPartnerAddressesService.main({
        where: { businessPartnerId: { eq: businessPartner.id } },
      })) as StoredPartnerAddress[]
    ).filter(({ externalId }) => (externalId ?? '') !== '');

    // An address that cannot be projected behaves like a missing one: the stored ones stay as they are.
    const fields = await this.addressFields(supplier.businessPartner, sapAddress);
    if (fields === null) return;

    await this.writeAddress(
      businessPartner,
      fields,
      fromSap.find(({ externalId }) => externalId === sapAddress.addressId),
    );

    for (const previous of fromSap) {
      if (previous.externalId === sapAddress.addressId) continue;
      if (!previous.isActive && !previous.isPrimary) continue;

      await this.updatePartnerAddressHandler.main({
        id: previous.id,
        isActive: false,
        isPrimary: false,
      });
    }
  }

  /** The address SAP owns, or `null` (logged) when it cannot be projected. */
  private async addressFields(
    businessPartner: string,
    address: SapSupplierAddress,
  ): Promise<SapOwnedAddressFields | null> {
    const { street, houseNumber, city, postalCode, country } = address;

    if (street === null || city === null || country === null) {
      this.logger.warn(
        `Business partner ${businessPartner}: address ${address.addressId} lacks street, city or country, so it is not projected`,
      );
      return null;
    }

    const resolved = await this.countryReader.findCountryByIso3166Alpha2(country);
    if (resolved === null) {
      this.logger.warn(
        `Business partner ${businessPartner}: address ${address.addressId} has the unknown country ${country}, so it is not projected`,
      );
      return null;
    }

    return {
      externalId: address.addressId,
      type: BusinessPartnerPortalPartnerAddressTypeEnum.BILLING,
      addressLine1: houseNumber === null ? street : `${street} ${houseNumber}`,
      city,
      postalCode,
      countryId: resolved.id,
      isPrimary: true,
      isActive: true,
    };
  }

  private async writeAddress(
    businessPartner: Pick<BusinessPartnerPortalBusinessPartner, 'id' | 'tenantId'>,
    fields: SapOwnedAddressFields,
    current: StoredPartnerAddress | undefined,
  ): Promise<void> {
    if (current === undefined) {
      await this.createPartnerAddressHandler.main({
        id: uuid(),
        tenantId: businessPartner.tenantId,
        businessPartnerId: businessPartner.id,
        ...fields,
        administrativeAreaLevel1Id: null,
        administrativeAreaLevel2Id: null,
        administrativeAreaLevel3Id: null,
      });
      return;
    }

    // Skip the handler when nothing changed: it would emit an `updated` event for no change.
    const changed = (Object.keys(fields) as (keyof SapOwnedAddressFields)[]).some(
      (key) => (current[key] ?? null) !== (fields[key] ?? null),
    );
    if (changed) await this.updatePartnerAddressHandler.main({ id: current.id, ...fields });
  }
}
