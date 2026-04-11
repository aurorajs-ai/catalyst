/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
// 1 - export DTOs
export { LibraryBookDto } from './dto/library-book.dto';
export { LibraryCreateBookDto } from './dto/library-create-book.dto';
export { LibraryUpdateBookByIdDto } from './dto/library-update-book-by-id.dto';
export { LibraryUpdateBooksDto } from './dto/library-update-books.dto';

// 2 - export controllers
export {
  LibraryCreateBookController,
  LibraryCreateBooksController,
  LibraryDeleteBookByIdController,
  LibraryDeleteBooksController,
  LibraryFindBookByIdController,
  LibraryFindBookController,
  LibraryGetBooksController,
  LibraryGetRawBooksController,
  LibraryPaginateBooksController,
  LibraryUpdateBookByIdController,
  LibraryUpdateBooksController,
  LibraryUpsertBookController,
};

// 3 - export resolvers
export {
  LibraryCreateBookResolver,
  LibraryCreateBooksResolver,
  LibraryDeleteBookByIdResolver,
  LibraryDeleteBooksResolver,
  LibraryFindBookByIdResolver,
  LibraryFindBookResolver,
  LibraryGetBooksResolver,
  LibraryGetRawBooksResolver,
  LibraryPaginateBooksResolver,
  LibraryUpdateBookByIdResolver,
  LibraryUpdateBooksResolver,
  LibraryUpsertBookResolver,
};

// 5 - import controllers
import { LibraryCreateBookController } from './controllers/library-create-book.controller';
import { LibraryCreateBooksController } from './controllers/library-create-books.controller';
import { LibraryDeleteBookByIdController } from './controllers/library-delete-book-by-id.controller';
import { LibraryDeleteBooksController } from './controllers/library-delete-books.controller';
import { LibraryFindBookByIdController } from './controllers/library-find-book-by-id.controller';
import { LibraryFindBookController } from './controllers/library-find-book.controller';
import { LibraryGetBooksController } from './controllers/library-get-books.controller';
import { LibraryGetRawBooksController } from './controllers/library-get-raw-books.controller';
import { LibraryPaginateBooksController } from './controllers/library-paginate-books.controller';
import { LibraryUpdateBookByIdController } from './controllers/library-update-book-by-id.controller';
import { LibraryUpdateBooksController } from './controllers/library-update-books.controller';
import { LibraryUpsertBookController } from './controllers/library-upsert-book.controller';

// 6 - import resolvers
import { LibraryCreateBookResolver } from './resolvers/library-create-book.resolver';
import { LibraryCreateBooksResolver } from './resolvers/library-create-books.resolver';
import { LibraryDeleteBookByIdResolver } from './resolvers/library-delete-book-by-id.resolver';
import { LibraryDeleteBooksResolver } from './resolvers/library-delete-books.resolver';
import { LibraryFindBookByIdResolver } from './resolvers/library-find-book-by-id.resolver';
import { LibraryFindBookResolver } from './resolvers/library-find-book.resolver';
import { LibraryGetBooksResolver } from './resolvers/library-get-books.resolver';
import { LibraryGetRawBooksResolver } from './resolvers/library-get-raw-books.resolver';
import { LibraryPaginateBooksResolver } from './resolvers/library-paginate-books.resolver';
import { LibraryUpdateBookByIdResolver } from './resolvers/library-update-book-by-id.resolver';
import { LibraryUpdateBooksResolver } from './resolvers/library-update-books.resolver';
import { LibraryUpsertBookResolver } from './resolvers/library-upsert-book.resolver';

export const LibraryBookApiControllers = [
  LibraryCreateBookController,
  LibraryCreateBooksController,
  LibraryPaginateBooksController,
  LibraryGetBooksController,
  LibraryGetRawBooksController,
  LibraryFindBookByIdController,
  LibraryFindBookController,
  LibraryUpdateBookByIdController,
  LibraryUpdateBooksController,
  LibraryUpsertBookController,
  LibraryDeleteBookByIdController,
  LibraryDeleteBooksController,
];

export const LibraryBookApiResolvers = [
  LibraryCreateBookResolver,
  LibraryCreateBooksResolver,
  LibraryPaginateBooksResolver,
  LibraryGetBooksResolver,
  LibraryGetRawBooksResolver,
  LibraryFindBookByIdResolver,
  LibraryFindBookResolver,
  LibraryUpdateBookByIdResolver,
  LibraryUpdateBooksResolver,
  LibraryUpsertBookResolver,
  LibraryDeleteBookByIdResolver,
  LibraryDeleteBooksResolver,
];
