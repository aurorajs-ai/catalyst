/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - multipart/form-data: text fields `id` and `quantity`, file part `photo`. The operation returns
 *    the item.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account.
 */
import {
  FixtureResolveStatefulItemDto,
  FixtureStatefulItemDto,
} from '@api/fixture/stateful-item/index.js';
import { FixtureResolveStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { FIXTURE_STATEFUL_ITEM_PHOTO_MAX_BYTES } from '@app/fixture/stateful-item/shared/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Readable } from 'node:stream';

// There is no `@types/multer` in this repository: `FileInterceptor` hands a memory file with this
// runtime shape whatever the ambient typings say.
interface MulterMemoryFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}

@ApiTags('[fixture] stateful-item')
@Controller('fixture/stateful-item/resolve')
@Auth('fixture.statefulItem.update')
export class FixtureResolveStatefulItemController {
  constructor(private readonly handler: FixtureResolveStatefulItemHandler) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: FIXTURE_STATEFUL_ITEM_PHOTO_MAX_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'resolve stateful-item' })
  @ApiCreatedResponse({
    description: 'The item has been resolved: it is READY and keeps its quantity and photo.',
    type: FixtureStatefulItemDto,
  })
  async main(
    @Body() payload: FixtureResolveStatefulItemDto,
    @UploadedFile() photo: MulterMemoryFile | undefined,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    if (!photo) {
      throw new BadRequestException('Missing "photo" multipart part.');
    }

    return await this.handler.main(
      {
        id: payload.id,
        // Multipart text fields arrive as strings; the handler rejects anything but a whole number.
        quantity: Number(payload.quantity),
        photo: {
          stream: Readable.from(photo.buffer),
          filename: photo.originalname,
          mimetype: photo.mimetype,
        },
      },
      {
        currentAccount,
        timezone,
        repositoryOptions: { auditing },
      },
    );
  }
}
