import {
  LibraryBookHandlers,
  LibraryBookModel,
  LibraryBookServices,
  LibrarySequelizeBookRepository,
} from './book';

/**
 * @aurora-catalyst-generated
 * @source cliter/library
 */
export const LibraryHandlers = [...LibraryBookHandlers];
export const LibraryServices = [...LibraryBookServices];
export const LibraryModels = [LibraryBookModel];
export const LibraryRepositories = [LibrarySequelizeBookRepository];
