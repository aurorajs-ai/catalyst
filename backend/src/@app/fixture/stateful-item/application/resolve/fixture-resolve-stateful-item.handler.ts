/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - the payload is FixtureResolveStatefulItemPayload and the operation returns the item with a
 *    signed photo url. @ApplySchema is not used: the payload is not aggregate-shaped (the file is a
 *    stream) and `quantity` and `photo` are readOnly, which the pipeline would reject.
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import {
  FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
  FIXTURE_STATEFUL_ITEM_STATE_FIELD,
} from '@app/fixture/shared/index.js';
import { FixtureFindStatefulItemByIdService } from '@app/fixture/stateful-item/application/find/fixture-find-stateful-item-by-id.service.js';
import { FixtureUpdateStatefulItemByIdService } from '@app/fixture/stateful-item/application/update/fixture-update-stateful-item-by-id.service.js';
import { FixtureDrizzleStatefulItemRepository } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
import {
  fixtureDetectStatefulItemPhotoType,
  fixtureReadStatefulItemPhoto,
  fixtureSignStatefulItemPhotoUrl,
} from '@app/fixture/stateful-item/shared/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineReader,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import {
  STORAGE_ACCOUNT_FILE_MANAGER,
  STORAGE_ACCOUNT_VISIBILITY,
  type IStorageAccountFileManager,
  type StorageAccountFileManagerFile,
  type StorageAccountFileManagerUploadedFile,
} from '@bridges/storage-account/file-manager/index.js';
import {
  STORAGE_ACCOUNT_SIGNED_URL,
  type IStorageAccountSignedUrl,
} from '@bridges/storage-account/signed-url/index.js';
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';

/** State the item is resolved to: the machine of the fixture declares `ERROR` to `READY` as manual. */
const RESOLVED_STATE_CODE = 'READY';

/** Largest value the `quantity` column (integer) holds. */
const MAX_QUANTITY = 2_147_483_647;

export interface FixtureResolveStatefulItemPayload {
  id: string;
  quantity: number;
  /** Already resolved to a stream by the transport; its declared type and name are never trusted. */
  photo: StorageAccountFileManagerUploadedFile;
}

@Injectable()
export class FixtureResolveStatefulItemHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: FixtureFindStatefulItemByIdService,
    private readonly repository: FixtureDrizzleStatefulItemRepository,
    private readonly updateByIdService: FixtureUpdateStatefulItemByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER)
    private readonly fileManager: IStorageAccountFileManager,
    @Inject(STORAGE_ACCOUNT_SIGNED_URL)
    private readonly signedUrl: IStorageAccountSignedUrl,
  ) {}

  /**
   * Resolves an item in `ERROR`: stores the photo, moves the item to `READY` through the state
   * machine port and saves quantity and photo, all or nothing.
   *
   * @rule BR-AUTOMATION-STATE-MACHINE-003
   * @rule BR-AUTOMATION-STATE-MACHINE-004
   * @rule BR-AUTOMATION-STATE-MACHINE-011
   */
  @EmitEvent('fixture.statefulItem.resolved')
  async main(
    payload: FixtureResolveStatefulItemPayload,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<FixtureStatefulItem> {
    const { id, quantity } = payload;

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new BadRequestException('The quantity must be a positive whole number.');
    }

    if (!payload.photo?.stream) {
      throw new BadRequestException('The photo is required.');
    }

    // The type comes from the bytes, never from what the client declares.
    const bytes = await fixtureReadStatefulItemPhoto(payload.photo.stream);
    const photoType = fixtureDetectStatefulItemPhotoType(bytes);

    if (!photoType) {
      throw new BadRequestException('The photo must be a JPEG, PNG or WebP image.');
    }

    const fileId = randomUUID();
    const [photo] = await this.fileManager.uploadFiles(
      [
        {
          id: fileId,
          file: {
            stream: Readable.from(bytes),
            filename: `${fileId}${photoType.extension}`,
            mimetype: photoType.mimetype,
          },
          relativePathSegments: ['fixture', 'stateful-item', id],
        },
      ],
      { visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE },
    );

    try {
      await this.resolveInTransaction(id, quantity, photo, handlerMeta);
    } catch (error) {
      // The blob is already written: delete it, and never let a failed deletion hide the cause.
      await this.fileManager
        .deleteFile({
          filename: photo.filename,
          relativePathSegments: photo.relativePathSegments,
          containerName: photo.containerName,
          visibility: photo.visibility,
        })
        .catch(() => undefined);
      throw error;
    }

    const statefulItem = await this.findByIdService.main(id, {}, handlerMeta);

    return fixtureSignStatefulItemPhotoUrl(statefulItem, this.signedUrl);
  }

  private async resolveInTransaction(
    id: string,
    quantity: number,
    photo: StorageAccountFileManagerFile,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<void> {
    // Read before the transaction: a read inside it takes a second pool connection while the first
    // one holds the row lock, so N simultaneous calls on a pool of N would wait for each other.
    const resolvedState = await this.stateReader.findStateByCode(
      FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
      FIXTURE_STATEFUL_ITEM_STATE_FIELD,
      RESOLVED_STATE_CODE,
    );

    if (!resolvedState) {
      throw new InternalServerErrorException(
        `The state machine of ${FIXTURE_STATEFUL_ITEM_ENTITY_TYPE} has no ${RESOLVED_STATE_CODE} state`,
      );
    }

    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      // The row stays locked until the transaction ends: a concurrent resolve of the same item waits
      // here, then reads the state the first one left and the port rejects its transition.
      const statefulItem = await this.repository.findByIdForUpdate(id, { transaction: tx });

      if (!statefulItem) {
        throw new NotFoundException(`FixtureStatefulItem with id: ${id}, not found`);
      }

      // The port validates the edge from the STORED state and, for a manual one, the roles of the
      // account: a rejection rolls everything back before any field is written.
      const targetState = await this.transitioner.transition(
        FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
        FIXTURE_STATEFUL_ITEM_STATE_FIELD,
        id,
        statefulItem.stateId,
        resolvedState.id,
        false,
        handlerMeta?.currentAccount ?? null,
        txHandlerMeta.repositoryOptions!,
      );

      await this.updateByIdService.main(
        { id, stateId: targetState.id, quantity, photo },
        undefined,
        txHandlerMeta,
      );
    });
  }
}
