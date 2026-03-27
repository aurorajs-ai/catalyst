/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryCountBookService } from '@app/library/book';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryCountBookHandler {
  constructor(private readonly countService: LibraryCountBookService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    timezone?: string,
  ): Promise<number> {
    return await this.countService.main(queryStatement, constraint, {
      timezone,
    });
  }
}
