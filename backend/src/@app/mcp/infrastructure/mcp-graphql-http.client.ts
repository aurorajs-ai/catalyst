import { AudienceConfinementService } from '@aurora/modules/authentication/index.js';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { McpGraphqlClient, McpGraphqlResult } from '../domain/index.js';

/**
 * Posts to the GraphQL endpoint of THIS process (loopback), so the caller's token never leaves the
 * host and the whole pipeline (permission guard, tenant constraint, DSL validation, masking) runs
 * as for any GraphQL client. The port is the one `main.ts` listens on.
 */
@Injectable()
export class McpGraphqlHttpClient implements McpGraphqlClient {
  constructor(
    private readonly configService: ConfigService,
    private readonly audienceConfinement: AudienceConfinementService,
  ) {}

  async execute(input: {
    query: string;
    variables: Record<string, unknown>;
    authorization: string;
  }): Promise<McpGraphqlResult> {
    const port = this.configService.get<number | string>('APP_PORT') ?? 3000;
    // The MCP-audience token is refused on /graphql unless the call carries the process secret:
    // this header is what tells the authentication layer the call comes from this process.
    const { name, value } = this.audienceConfinement.internalCallHeader;
    const response = await fetch(`http://127.0.0.1:${port}/graphql`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: input.authorization,
        [name]: value,
      },
      body: JSON.stringify({ query: input.query, variables: input.variables }),
    });

    const body = (await response.json()) as McpGraphqlResult;
    if (!body.data && !body.errors) throw new Error('Not a GraphQL response.');
    return body;
  }
}
