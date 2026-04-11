/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryGetRawBooksService } from '@app/library/book';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryGetRawBooksHandler {
  constructor(private readonly getRawService: LibraryGetRawBooksService) {}

  async main(rawSQL?: string, handlerMeta?: HandlerMeta): Promise<LibraryBook[]> {
    return await this.getRawService.main(rawSQL, handlerMeta);
  }
}
