/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryCreateBookInput } from '@api/graphql';
import {
  LibraryCreateBookService,
  LibraryFindBookByIdService,
} from '@app/library/book';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryCreateBookHandler {
  constructor(
    private readonly createService: LibraryCreateBookService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  async main(
    payload: LibraryCreateBookInput,
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<LibraryBook> {
    await this.createService.main(payload, {
      timezone,
      repositoryOptions: {
        auditing,
      },
    });

    return await this.findByIdService.main(
      payload.id,
      {},
      {
        timezone,
      },
    );
  }
}
