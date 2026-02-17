import { join } from 'node:path';

export class Fs {
  static storagePublicAbsoluteDirectoryPath(
    relativePathSegments: string[],
  ): string {
    return join(Fs.storagePublicBasePath(), ...relativePathSegments);
  }

  static storagePublicAbsoluteDirectoryURL(
    relativePathSegments: string[],
  ): string {
    return `${Fs.storagePublicBaseURL()}/${relativePathSegments.join('/')}`;
  }

  static storagePublicAbsolutePath(
    relativePathSegments: string[],
    filename: string,
  ): string {
    return join(Fs.storagePublicBasePath(), ...relativePathSegments, filename);
  }

  static storagePublicAbsoluteURL(
    relativePathSegments: string[],
    filename: string,
  ): string {
    return `${Fs.storagePublicAbsoluteDirectoryURL(
      relativePathSegments,
    )}/${filename}`;
  }

  static storagePublicBasePath(): string {
    return join(process.cwd(), process.env.STORAGE_ACCOUNT_PUBLIC_PATH!);
  }

  static storagePublicBaseURL(): string {
    return `${process.env.STORAGE_ACCOUNT_URL}/${process.env.STORAGE_ACCOUNT_PUBLIC_PATH}`;
  }

  static storagePublicRelativeURL(
    relativePathSegments: string[],
    filename: string,
  ): string {
    return `${relativePathSegments.join('/')}/${filename}`;
  }

  static getRelativePathSegments(
    relativePathSegments: string[],
    defaultRelativePathSegments: string[] = ['tmp'],
  ): string[] {
    return Array.isArray(relativePathSegments) &&
      relativePathSegments.length > 0
      ? relativePathSegments
      : defaultRelativePathSegments;
  }
}
