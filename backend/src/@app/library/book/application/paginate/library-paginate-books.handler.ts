/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { LibraryPaginateBooksService } from '@app/library/book';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryPaginateBooksHandler {
  constructor(private readonly paginateService: LibraryPaginateBooksService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    timezone?: string,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, {
      timezone,
    });
  }
}
