import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Observable } from 'rxjs';
export declare class AuthorizationDisabledAdapterGuard implements CanActivate {
    canActivate(_context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean>;
}
//# sourceMappingURL=authorization-disabled-adapter.guard.d.ts.map