import { OAuthFindClientByIdService } from '@app/o-auth/client/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { IamClientWithApplications, IIamClientReader } from '@bridges/iam/client/index.js';
import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthClientReaderAdapter implements IIamClientReader {
  constructor(private readonly findByIdService: OAuthFindClientByIdService) {}

  async findByIdWithApplications(id: string): Promise<IamClientWithApplications> {
    // Aurora Query DSL: eager-load the applications relation (D3a).
    const client = await this.findByIdService.main(id, {
      relations: { applications: true },
    } satisfies QueryStatement);

    if (!client) {
      throw new NotFoundException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `OAuthClient with id: ${id}, not found`,
        translation: 'o-auth.error.clientNotFound',
        placeholders: { id },
      });
    }

    const applications =
      (client as { applications?: { code?: string | null }[] }).applications ?? [];

    return {
      id: client.id,
      applicationCodes: applications
        .map((application) => application?.code)
        .filter((code): code is string => Boolean(code)),
    };
  }
}
