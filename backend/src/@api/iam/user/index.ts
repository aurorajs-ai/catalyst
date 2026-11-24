/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
// 1 - export DTOs
export { IamUpdateUserByIdDto } from './dto/iam-update-user-by-id.dto.js';
export { IamForgotPasswordUserDto } from './dto/iam-forgot-password-user.dto.js';
export { IamResetPasswordUserDto } from './dto/iam-reset-password-user.dto.js';
export { IamUpdateUsersDto } from './dto/iam-update-users.dto.js';
export { IamUserDto } from './dto/iam-user.dto.js';

// 2 - export controllers
export { IamForgotPasswordUserController, IamResetPasswordUserController };

// 3 - export resolvers
export {};

// 4 - import controllers
import { IamForgotPasswordUserController } from './controllers/iam-forgot-password-user.controller.js';
import { IamResetPasswordUserController } from './controllers/iam-reset-password-user.controller.js';

// 5 - import resolvers

export const IamUserApiControllers = [
  IamForgotPasswordUserController,
  IamResetPasswordUserController,
];

export const IamUserApiResolvers = [];
