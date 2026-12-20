import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { AuditLogsService } from './audit-logs.service';

class AuditLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resource?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  action?: string;
}

@ApiTags('Admin Audit Logs')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/audit-logs', version: '1' })
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @RequirePermissions('audit_logs.read')
  @ApiOperation({ summary: 'List paginated administrative audit logs' })
  async findAll(@Query() query: AuditLogsQueryDto) {
    const result = await this.auditLogsService.findAll(query);
    return buildSuccessResponse(result.items, 'Audit logs fetched successfully', result.meta);
  }
}
