/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBooksInput } from '@api/graphql';
import {
  LibraryGetBooksService,
  LibraryUpdateBooksService,
} from '@app/library/book';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryUpdateBooksHandler {
  constructor(
    private readonly updateService: LibraryUpdateBooksService,
    private readonly getService: LibraryGetBooksService,
  ) {}

  async main(
    payload: LibraryUpdateBooksInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<LibraryBook[]> {
    await this.updateService.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: {
        auditing,
      },
    });

    return await this.getService.main(queryStatement, constraint, {
      timezone,
    });
  }
}
