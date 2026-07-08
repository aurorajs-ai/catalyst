import { storageAccountVerifyPrivateUrlSignature } from '@app/storage-account/shared-access-signature';
import {
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { constants, createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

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
  @Get('private/*path')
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

  private resolveWithinPrivateRoot(relativePath: string): string {
    const configuredPrivatePath = process.env.STORAGE_ACCOUNT_PRIVATE_PATH;
    // Fail-closed: never serve from the process cwd if the private root is unset.
    if (!configuredPrivatePath || configuredPrivatePath.length === 0) {
      throw new ForbiddenException();
    }

    const privateRoot = resolve(process.cwd(), configuredPrivatePath);
    const absolutePath = resolve(privateRoot, relativePath);

    if (absolutePath !== privateRoot && !absolutePath.startsWith(privateRoot + sep)) {
      throw new ForbiddenException();
    }

    return absolutePath;
  }

  private resolveContentType(absolutePath: string): string {
    return CONTENT_TYPE_BY_EXTENSION[extname(absolutePath).toLowerCase()] ?? DEFAULT_CONTENT_TYPE;
  }
}
