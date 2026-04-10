import { JwtStrategy } from '@app/authorization-code/jwt.strategy';
import { SharedModule } from '@aurora/shared.module';
import { Global, Module } from '@nestjs/common';
import { AuthController } from './controllers/auth.controller';

@Global()
@Module({
  imports: [SharedModule],
  controllers: [AuthController],
  providers: [JwtStrategy],
})
export class AuthorizationCodeModule {}
