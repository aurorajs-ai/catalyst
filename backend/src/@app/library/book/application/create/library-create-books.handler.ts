/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryCreateBookInput } from '@api/graphql';
import { LibraryCreateBooksService } from '@app/library/book';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryCreateBooksHandler {
  constructor(private readonly createService: LibraryCreateBooksService) {}

  async main(
    payload: LibraryCreateBookInput[],
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, {
      timezone,
      repositoryOptions: {
        auditing,
      },
    });

    return true;
  }
}
