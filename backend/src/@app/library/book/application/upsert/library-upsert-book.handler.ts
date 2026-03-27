/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBookByIdInput } from '@api/graphql';
import {
  LibraryFindBookByIdService,
  LibraryUpsertBookService,
} from '@app/library/book';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryUpsertBookHandler {
  constructor(
    private readonly upsertService: LibraryUpsertBookService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  async main(
    payload: LibraryUpdateBookByIdInput,
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<LibraryBook> {
    await this.upsertService.main(payload, {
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
