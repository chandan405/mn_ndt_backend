import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { CreateRoleDto, UpdateRoleDto } from './dto/roles.dto';
import { RolesService, RoleWithUserCount } from './roles.service';

@ApiTags('Admin Roles')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/roles', version: '1' })
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  private assertSuperAdmin(user: AuthenticatedUser): void {
    if (!user.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException(
        'Only SUPER_ADMIN can create, modify, or delete roles and permissions',
      );
    }
  }

  @Get()
  @RequirePermissions('roles.manage')
  @ApiOperation({ summary: 'List all roles and their assigned permissions' })
  async findAll(): Promise<ReturnType<typeof buildSuccessResponse<RoleWithUserCount[]>>> {
    const roles = await this.rolesService.findAll();
    return buildSuccessResponse(roles, 'Roles fetched successfully');
  }

  @Post()
  @RequirePermissions('roles.manage')
  @ApiOperation({ summary: 'Create a custom role (Super Admin only)' })
  async create(@Body() dto: CreateRoleDto, @CurrentUser() user: AuthenticatedUser) {
    this.assertSuperAdmin(user);
    const role = await this.rolesService.create(dto);
    return buildSuccessResponse(role, 'Role created successfully');
  }

  @Patch(':id')
  @RequirePermissions('roles.manage')
  @ApiOperation({ summary: 'Update role permissions or metadata (Super Admin only)' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.assertSuperAdmin(user);
    const role = await this.rolesService.update(id, dto);
    return buildSuccessResponse(role, 'Role updated successfully');
  }

  @Delete(':id')
  @RequirePermissions('roles.manage')
  @ApiOperation({ summary: 'Delete a custom role (Super Admin only)' })
  async remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    this.assertSuperAdmin(user);
    await this.rolesService.remove(id);
    return buildSuccessResponse(null, 'Role deleted successfully');
  }
}
