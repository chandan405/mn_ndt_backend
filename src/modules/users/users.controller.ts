import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('Admin Users')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'List staff user accounts' })
  async findAll(@Query() query: PaginationQueryDto) {
    const result = await this.usersService.findAll(query);
    return buildSuccessResponse(result.items, 'Users fetched successfully', result.meta);
  }

  @Get('roles')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'List assignable roles for user creation and editing' })
  async getAssignableRoles(@CurrentUser() user: AuthenticatedUser) {
    const roles = await this.usersService.getAssignableRoles(user);
    return buildSuccessResponse(roles, 'Assignable roles fetched successfully');
  }

  @Get('permissions')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'List granular permissions for user creation and editing' })
  async getAssignablePermissions() {
    const permissions = await this.usersService.getAssignablePermissions();
    return buildSuccessResponse(permissions, 'Assignable permissions fetched successfully');
  }

  @Get(':id')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Get user by ID' })
  async findOne(@Param('id') id: string) {
    const user = await this.usersService.findById(id);
    return buildSuccessResponse(user, 'User fetched successfully');
  }

  @Post()
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Create a new staff user' })
  async create(@Body() dto: CreateUserDto, @CurrentUser() actor: AuthenticatedUser) {
    const user = await this.usersService.create(dto, actor);
    return buildSuccessResponse(user, 'User created successfully');
  }

  @Patch(':id')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Update a user account or role assignments' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    const user = await this.usersService.update(id, dto, actor);
    return buildSuccessResponse(user, 'User updated successfully');
  }

  @Delete(':id')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Soft-delete a user account' })
  async remove(@Param('id') id: string, @CurrentUser() actor: AuthenticatedUser) {
    await this.usersService.softDelete(id, actor);
    return buildSuccessResponse(null, 'User deactivated successfully');
  }
}
