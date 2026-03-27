/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryGetRawBooksService } from '@app/library/book';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryGetRawBooksHandler {
  constructor(private readonly getRawService: LibraryGetRawBooksService) {}

  async main(rawSQL?: string, timezone?: string): Promise<LibraryBook[]> {
    return await this.getRawService.main(rawSQL, {
      timezone,
    });
  }
}
