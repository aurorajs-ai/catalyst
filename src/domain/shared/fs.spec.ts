import { join } from 'node:path';
import { Fs } from './fs';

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
      const result = Fs.storagePublicAbsoluteDirectoryPath(['images', 'avatars']);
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
});
