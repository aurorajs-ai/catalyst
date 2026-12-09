/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamForgotPasswordUserDto } from '@api/iam/user/index.js';
import { IamForgotPasswordUserHandler } from '@app/iam/user/index.js';
import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

const THROTTLE_LIMIT = Number(process.env.THROTTLE_IAM_PASSWORD_RESET_LIMIT ?? 5);
const THROTTLE_TTL_MS = Number(process.env.THROTTLE_IAM_PASSWORD_RESET_TTL_MS ?? 60_000);

/**
 * Public endpoint (no @Auth): the caller has no session. REST only. No @Auditing, @Timezone or
 * constraint parameter on purpose — there is no account to attribute, and without the parameter
 * nothing can carry the email into audit data.
 */
@ApiTags('[iam] user')
@Controller('iam/user/forgot-password')
export class IamForgotPasswordUserController {
  constructor(private readonly handler: IamForgotPasswordUserHandler) {}

  @Post()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
  @ApiOperation({ summary: 'Email a single-use password reset link' })
  @ApiOkResponse({
    description: 'Always true, whether or not the email belongs to an active account.',
    type: Boolean,
  })
  async main(@Body() payload: IamForgotPasswordUserDto): Promise<boolean> {
    // Only the declared key is forwarded: any other key of the body is dropped here.
    return await this.handler.main({ email: payload.email });
  }
}
