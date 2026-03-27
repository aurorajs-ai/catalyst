/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBookByIdInput } from '@api/graphql';
import {
  LibraryFindBookByIdService,
  LibraryUpdateBookByIdService,
} from '@app/library/book';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LibraryUpdateBookByIdHandler {
  constructor(
    private readonly updateByIdService: LibraryUpdateBookByIdService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  async main(
    payload: LibraryUpdateBookByIdInput,
    constraint?: QueryStatement,
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<LibraryBook> {
    const book = await this.findByIdService.main(payload.id, constraint, {
      timezone,
    });

    if (!book) {
      throw new NotFoundException(
        `LibraryBook with id: ${payload.id}, not found`,
      );
    }

    const dataToUpdate = Obj.diff(payload, book);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      {
        timezone,
        repositoryOptions: {
          auditing,
        },
      },
    );

    return await this.findByIdService.main(payload.id, constraint, {
      timezone,
    });
  }
}
