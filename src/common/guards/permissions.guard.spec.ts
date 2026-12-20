import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let reflector: { getAllAndOverride: jest.Mock };

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new PermissionsGuard(reflector as unknown as Reflector);
  });

  function mockContext(user?: { roles: string[]; permissions: string[] }): ExecutionContext {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  }

  it('allows public routes without user', () => {
    reflector.getAllAndOverride.mockReturnValueOnce(true);
    expect(guard.canActivate(mockContext(undefined))).toBe(true);
  });

  it('allows SUPER_ADMIN regardless of permission list', () => {
    reflector.getAllAndOverride
      .mockReturnValueOnce(false) // isPublic
      .mockReturnValueOnce(['users.manage']); // requiredPermissions

    expect(guard.canActivate(mockContext({ roles: ['SUPER_ADMIN'], permissions: ['*'] }))).toBe(
      true,
    );
  });

  it('denies access when required permission is missing', () => {
    reflector.getAllAndOverride
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(['enquiries.assign']);

    expect(() =>
      guard.canActivate(mockContext({ roles: ['VIEWER'], permissions: ['enquiries.read'] })),
    ).toThrow(ForbiddenException);
  });

  it('grants access when all required permissions are present', () => {
    reflector.getAllAndOverride
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(['enquiries.read', 'enquiries.update']);

    expect(
      guard.canActivate(
        mockContext({
          roles: ['ENQUIRY_MANAGER'],
          permissions: ['enquiries.read', 'enquiries.update'],
        }),
      ),
    ).toBe(true);
  });
});
