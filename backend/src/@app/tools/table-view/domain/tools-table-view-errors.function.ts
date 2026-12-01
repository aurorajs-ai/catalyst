import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

// `statusCode` in each body is what lets @nestjs/apollo surface the error as its GraphQL status
// instead of masking it as a 500.

export function toolsTableViewInvalidTableId(): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'The tableId must be <bc>.<module>.<variant>[.<dataKey>] in camelCase segments',
    translation: 'tools.error.tableViewInvalidTableId',
  });
}

export function toolsTableViewInvalidName(): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'The name of a view must have between 1 and 128 characters',
    translation: 'tools.error.tableViewInvalidName',
  });
}

export function toolsTableViewInvalidState(detail: string): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: `The view state is not valid: ${detail}`,
    translation: 'tools.error.tableViewInvalidState',
    placeholders: { detail },
  });
}

export function toolsTableViewForbidden(permission: string): ForbiddenException {
  return new ForbiddenException({
    statusCode: 403,
    message: `Missing permission ${permission}`,
    translation: 'tools.error.tableViewForbidden',
    placeholders: { permission },
  });
}

export function toolsTableViewShareTenantInvalid(): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'A shared view needs one of the direct tenants of its owner',
    translation: 'tools.error.tableViewShareTenantInvalid',
  });
}

export function toolsTableViewDefaultNotShareable(): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'The default view cannot be shared',
    translation: 'tools.error.tableViewDefaultNotShareable',
  });
}

export function toolsTableViewForeignSharingChange(): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'The sharing of a view of another account cannot be changed',
    translation: 'tools.error.tableViewForeignSharingChange',
  });
}

export function toolsTableViewNotFound(id: string): NotFoundException {
  return new NotFoundException({
    statusCode: 404,
    message: `ToolsTableView with id: ${id}, not found`,
    translation: 'tools.error.tableViewNotFound',
    placeholders: { id },
  });
}
