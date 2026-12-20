import { Controller, Get } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { Permission, PermissionDocument } from '../../database/schemas';

@ApiTags('Admin Permissions')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/permissions', version: '1' })
export class PermissionsController {
  constructor(
    @InjectModel(Permission.name) private readonly permissionModel: Model<PermissionDocument>,
  ) {}

  @Get()
  @RequirePermissions('roles.manage')
  @ApiOperation({ summary: 'List all granular system permission codes' })
  async findAll() {
    const items = await this.permissionModel.find().sort({ module: 1, code: 1 }).lean();
    return buildSuccessResponse(items, 'Permissions fetched successfully');
  }
}
