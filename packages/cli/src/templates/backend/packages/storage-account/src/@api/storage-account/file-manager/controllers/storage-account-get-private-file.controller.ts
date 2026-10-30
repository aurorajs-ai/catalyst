import {
  storageAccountResolvePrivatePathWithinRoot,
  storageAccountVerifyPrivateUrlSignature,
} from '@app/storage-account/shared/index.js';
import {
  Controller,
  ForbiddenException,
  Get,
  Header,
  NotFoundException,
  Param,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { constants, createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { extname } from 'node:path';

// Minimal extension → Content-Type map for the common web/document types a
// private `<img src>` / download would request. Falls back to a binary type.
const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};
const DEFAULT_CONTENT_TYPE = 'application/octet-stream';

// Signature-gated private-file server. PUBLIC route (no `@Auth`): authorization
// is the HMAC signature itself, because an `<img src>` cannot carry a bearer
// token — this mirrors the Azure SAS model (D10). Fail-closed: anything wrong
// with the signature, path, or configuration yields 403 and streams nothing.
@Controller('storage-account/file-manager')
export class StorageAccountGetPrivateFileController {
  // `*path` captures the whole relative path after `/private/`. Express may hand
  // it back as a string or an array of segments; both are normalized below.
  //
  // Stored content is never trusted as active: `script-src 'none'` keeps an
  // uploaded `.svg`/`.html` from running script in the backend origin, and
  // `nosniff` keeps the browser on the declared Content-Type. Same pair as the
  // public root served by `ServerStaticModule`.
  @Get('private/*path')
  @Header('Content-Security-Policy', "script-src 'none'")
  @Header('X-Content-Type-Options', 'nosniff')
  async getPrivateFile(
    @Param('path') pathParam: string | string[],
    @Query('exp') expRaw: string,
    @Query('sig') sig: string,
  ): Promise<StreamableFile> {
    const relativePath = Array.isArray(pathParam) ? pathParam.join('/') : (pathParam ?? '');
    const exp = Number.parseInt(expRaw, 10);

    // 1. Authorize by signature. Canonicalization throws on a traversal attempt,
    //    a missing secret throws (fail-closed) — any throw is a 403, never a leak.
    let isSignatureValid = false;
    try {
      isSignatureValid = storageAccountVerifyPrivateUrlSignature(relativePath, exp, sig);
    } catch {
      throw new ForbiddenException();
    }
    if (!isSignatureValid) {
      throw new ForbiddenException();
    }

    // 2. Resolve under the private root with a containment check (D6, defense in
    //    depth — the signature already binds the canonical path).
    const absolutePath = this.resolveWithinPrivateRoot(relativePath);

    // 3. The signature has authorized this exact path, so a missing file is a
    //    genuine 404 (not an existence leak).
    try {
      await access(absolutePath, constants.F_OK);
    } catch {
      throw new NotFoundException();
    }

    return new StreamableFile(createReadStream(absolutePath), {
      type: this.resolveContentType(absolutePath),
    });
  }

  // Delegates the filesystem containment check to the SAME shared resolver
  // the local file-manager's private WRITE branch uses (D5): the write side
  // and the serve side can never disagree about what is "inside" the private
  // root. This is layered defense-in-depth ON TOP OF the signature check in
  // step 1 above (which uses the separate `storageAccountCanonicalizePrivatePath`
  // string-canonicalization, not filesystem resolution) — any failure here
  // (traversal, unsafe segment, or a missing `STORAGE_ACCOUNT_PRIVATE_PATH`)
  // is converted to the SAME public 403 contract this endpoint always had.
  private resolveWithinPrivateRoot(relativePath: string): string {
    const segments = relativePath.split('/');
    const filename = segments.pop() ?? '';

    try {
      return storageAccountResolvePrivatePathWithinRoot(segments, filename);
    } catch {
      throw new ForbiddenException();
    }
  }

  private resolveContentType(absolutePath: string): string {
    return CONTENT_TYPE_BY_EXTENSION[extname(absolutePath).toLowerCase()] ?? DEFAULT_CONTENT_TYPE;
  }
}
