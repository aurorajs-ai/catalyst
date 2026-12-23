import { Reflector } from '@nestjs/core';

/**
 * A route that takes a Bearer token and nothing else: `AuthenticationJwtGuard` does not read the
 * session cookie for it.
 */
export const BearerOnly = Reflector.createDecorator<object>();
