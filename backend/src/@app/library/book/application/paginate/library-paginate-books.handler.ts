/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { LibraryPaginateBooksService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryPaginateBooksHandler {
  constructor(private readonly paginateService: LibraryPaginateBooksService) {}

  @Format(LibraryBookFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
