/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import {
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { businessPartnerPortalComputeLegalEntityConfigurationComplete } from '@app/business-partner-portal/legal-entity/shared/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BusinessPartnerPortalLegalEntityCustomFieldValueService } from '../custom-field-value/business-partner-portal-legal-entity-custom-field-value.service.js';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateLegalEntityByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly customFieldValueService: BusinessPartnerPortalLegalEntityCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntity.updated')
  @ApplySchema({ schema: BusinessPartnerPortalLegalEntityFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    const { customFieldValues, ...basePayload } = payload;
    const legalEntity = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntity with id: ${payload.id}, not found`,
      );
    }

    // @rule BR-BPP-LEGAL-ENTITY-003 — recomputed here, AFTER @ApplySchema ran,
    // from the MERGE of the persisted record and the payload: an omitted key
    // keeps the persisted value, a key explicitly set to null clears it. The
    // persisted `legalEntity` comes from the SERVICE (not the @Format-decorated
    // handler), so mailboxCredentials arrives here as raw ciphertext, not the
    // masked `undefined` a client read would see — presence is all this needs.
    // Saving is one way back to `true` after the ingestion job set it to `false`
    // for rejected credentials; a successful mailbox connection test is the other.
    const isConfigurationComplete = businessPartnerPortalComputeLegalEntityConfigurationComplete({
      externalId: 'externalId' in payload ? payload.externalId : legalEntity.externalId,
      mailboxProvider:
        'mailboxProvider' in payload ? payload.mailboxProvider : legalEntity.mailboxProvider,
      mailboxAddress:
        'mailboxAddress' in payload ? payload.mailboxAddress : legalEntity.mailboxAddress,
      mailboxCredentials:
        'mailboxCredentials' in payload
          ? payload.mailboxCredentials
          : legalEntity.mailboxCredentials,
    });

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md. diffAtomic only compares
    // the payload's own keys against the persisted record, so folding
    // isConfigurationComplete into the payload BEFORE the diff is what makes
    // it a candidate at all — it then reaches dataToUpdate only when its
    // computed value actually differs from the persisted one.
    // basePayload (customFieldValues already stripped): the relation is never a column the
    // parent's own diff/update path should see.
    const dataToUpdate = Obj.diffAtomic<
      Omit<BusinessPartnerPortalUpdateLegalEntityByIdInput, 'customFieldValues'> & {
        isConfigurationComplete: boolean;
      }
    >({ ...basePayload, isConfigurationComplete }, legalEntity);
    await this.db.transaction!(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.updateByIdService.main(
        {
          ...dataToUpdate,
          id: payload.id,
        },
        constraint,
        txHandlerMeta,
      );
      await this.customFieldValueService.save(payload.id, customFieldValues, 'update', {
        transaction: tx,
      });
    });

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
