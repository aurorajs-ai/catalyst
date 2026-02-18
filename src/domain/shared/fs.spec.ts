import { EventEmitter } from 'node:events';
import { createWriteStream, unlink } from 'node:fs';
import { join } from 'node:path';
import { Fs } from './fs';

jest.mock('node:fs', () => ({
  createWriteStream: jest.fn(),
  unlink: jest.fn(),
}));

describe('Fs', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.STORAGE_ACCOUNT_PUBLIC_PATH = 'public/storage';
    process.env.STORAGE_ACCOUNT_URL = 'https://cdn.example.com';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe('storagePublicBasePath', () => {
    test('returns absolute path using cwd and STORAGE_ACCOUNT_PUBLIC_PATH', () => {
      const result = Fs.storagePublicBasePath();
      expect(result).toBe(join(process.cwd(), 'public/storage'));
    });
  });

  describe('storagePublicBaseURL', () => {
    test('returns URL combining STORAGE_ACCOUNT_URL and STORAGE_ACCOUNT_PUBLIC_PATH', () => {
      const result = Fs.storagePublicBaseURL();
      expect(result).toBe('https://cdn.example.com/public/storage');
    });
  });

  describe('storagePublicAbsoluteDirectoryPath', () => {
    test('joins base path with relative segments', () => {
      const result = Fs.storagePublicAbsoluteDirectoryPath([
        'images',
        'avatars',
      ]);
      expect(result).toBe(
        join(process.cwd(), 'public/storage', 'images', 'avatars'),
      );
    });

    test('handles single segment', () => {
      const result = Fs.storagePublicAbsoluteDirectoryPath(['uploads']);
      expect(result).toBe(join(process.cwd(), 'public/storage', 'uploads'));
    });

    test('handles empty segments array', () => {
      const result = Fs.storagePublicAbsoluteDirectoryPath([]);
      expect(result).toBe(join(process.cwd(), 'public/storage'));
    });
  });

  describe('storagePublicAbsoluteDirectoryURL', () => {
    test('joins base URL with relative segments using /', () => {
      const result = Fs.storagePublicAbsoluteDirectoryURL([
        'images',
        'avatars',
      ]);
      expect(result).toBe(
        'https://cdn.example.com/public/storage/images/avatars',
      );
    });

    test('handles single segment', () => {
      const result = Fs.storagePublicAbsoluteDirectoryURL(['uploads']);
      expect(result).toBe('https://cdn.example.com/public/storage/uploads');
    });
  });

  describe('storagePublicAbsolutePath', () => {
    test('returns absolute file path with segments and filename', () => {
      const result = Fs.storagePublicAbsolutePath(
        ['images', 'avatars'],
        'photo.jpg',
      );
      expect(result).toBe(
        join(process.cwd(), 'public/storage', 'images', 'avatars', 'photo.jpg'),
      );
    });

    test('handles empty segments with just filename', () => {
      const result = Fs.storagePublicAbsolutePath([], 'file.txt');
      expect(result).toBe(join(process.cwd(), 'public/storage', 'file.txt'));
    });
  });

  describe('storagePublicAbsoluteURL', () => {
    test('returns absolute URL with segments and filename', () => {
      const result = Fs.storagePublicAbsoluteURL(
        ['images', 'avatars'],
        'photo.jpg',
      );
      expect(result).toBe(
        'https://cdn.example.com/public/storage/images/avatars/photo.jpg',
      );
    });

    test('handles single segment', () => {
      const result = Fs.storagePublicAbsoluteURL(['docs'], 'readme.pdf');
      expect(result).toBe(
        'https://cdn.example.com/public/storage/docs/readme.pdf',
      );
    });
  });

  describe('storagePublicRelativeURL', () => {
    test('returns relative URL with segments and filename', () => {
      const result = Fs.storagePublicRelativeURL(
        ['images', 'avatars'],
        'photo.jpg',
      );
      expect(result).toBe('images/avatars/photo.jpg');
    });

    test('handles single segment', () => {
      const result = Fs.storagePublicRelativeURL(['uploads'], 'file.txt');
      expect(result).toBe('uploads/file.txt');
    });

    test('does not include base URL or base path', () => {
      const result = Fs.storagePublicRelativeURL(['a', 'b'], 'c.png');
      expect(result).not.toContain('https://');
      expect(result).not.toContain(process.cwd());
      expect(result).toBe('a/b/c.png');
    });
  });

  describe('getRelativePathSegments', () => {
    test('returns provided segments when non-empty', () => {
      const result = Fs.getRelativePathSegments(['images', 'avatars']);
      expect(result).toEqual(['images', 'avatars']);
    });

    test('returns default segments when array is empty', () => {
      const result = Fs.getRelativePathSegments([]);
      expect(result).toEqual(['tmp']);
    });

    test('returns custom default when array is empty and default is provided', () => {
      const result = Fs.getRelativePathSegments([], ['uploads', 'pending']);
      expect(result).toEqual(['uploads', 'pending']);
    });

    test('returns provided segments even if default is given', () => {
      const result = Fs.getRelativePathSegments(['docs'], ['fallback']);
      expect(result).toEqual(['docs']);
    });
  });

  describe('storageStream', () => {
    test('resolves when the write stream finishes', async () => {
      const writeStream = new EventEmitter();
      (createWriteStream as jest.Mock).mockReturnValue(writeStream);

      const readable = new EventEmitter() as EventEmitter & { pipe: jest.Mock };
      readable.pipe = jest.fn();

      const promise = Fs.storageStream('/tmp/test.txt', readable);

      writeStream.emit('finish');

      await expect(promise).resolves.toBeUndefined();
      expect(createWriteStream).toHaveBeenCalledWith('/tmp/test.txt');
      expect(readable.pipe).toHaveBeenCalledWith(writeStream);
    });

    test('rejects and removes file on write stream error', async () => {
      const writeStream = new EventEmitter();
      (createWriteStream as jest.Mock).mockReturnValue(writeStream);
      (unlink as unknown as jest.Mock).mockImplementation((_path, cb) => cb());

      const readable = new EventEmitter() as EventEmitter & { pipe: jest.Mock };
      readable.pipe = jest.fn();

      const promise = Fs.storageStream('/tmp/test.txt', readable);

      const error = new Error('disk full');
      writeStream.emit('error', error);

      await expect(promise).rejects.toBe(error);
      expect(unlink).toHaveBeenCalledWith(
        '/tmp/test.txt',
        expect.any(Function),
      );
    });

    test('destroys write stream on readable stream error', () => {
      const writeStream = new EventEmitter() as EventEmitter & {
        destroy: jest.Mock;
      };
      writeStream.destroy = jest.fn();
      (createWriteStream as jest.Mock).mockReturnValue(writeStream);

      const readable = new EventEmitter() as EventEmitter & { pipe: jest.Mock };
      readable.pipe = jest.fn();

      Fs.storageStream('/tmp/test.txt', readable);

      const error = new Error('upstream failure');
      readable.emit('error', error);

      expect(writeStream.destroy).toHaveBeenCalledWith(error);
    });
  });
});
