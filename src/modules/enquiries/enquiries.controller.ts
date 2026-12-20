import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsOptional, IsString } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ApiSuccessResponse } from '../../common/dto/api-response.dto';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { EnquiryStatus } from '../../database/schemas';
import {
  AddEnquiryActivityDto,
  AssignEnquiryDto,
  CreateEnquiryDto,
  UpdateEnquiryStatusDto,
} from './dto/enquiries.dto';
import { EnquiriesService } from './enquiries.service';

class EnquiriesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: EnquiryStatus })
  @IsOptional()
  @IsEnum(EnquiryStatus)
  status?: EnquiryStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  priority?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  assignedTo?: string;
}

@ApiTags('Enquiry CRM')
@Controller({ version: '1' })
export class EnquiriesController {
  constructor(private readonly enquiriesService: EnquiriesService) {}

  @Public()
  @Post('enquiries')
  @ApiOperation({ summary: 'Submit a service or quote enquiry (idempotent, public)' })
  async submitPublic(
    @Body() dto: CreateEnquiryDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const data = await this.enquiriesService.submitPublicEnquiry(dto, idempotencyKey);
    return buildSuccessResponse(data, 'Enquiry submitted successfully');
  }

  @Get('admin/enquiries')
  @ApiBearerAuth('access-token')
  @RequirePermissions('enquiries.read')
  @ApiOperation({ summary: 'List enquiries with filters and pagination (Admin)' })
  async findAllAdmin(@Query() query: EnquiriesQueryDto) {
    const result = await this.enquiriesService.findAllAdmin(query);
    return buildSuccessResponse(result.items, 'Enquiries fetched successfully', result.meta);
  }

  @Get('admin/enquiries/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('enquiries.read')
  @ApiOperation({ summary: 'Get enquiry details and internal CRM activity log (Admin)' })
  async findOne(@Param('id') id: string): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.enquiriesService.findByIdAdmin(id);
    return buildSuccessResponse(data, 'Enquiry fetched successfully');
  }

  @Patch('admin/enquiries/:id/status')
  @ApiBearerAuth('access-token')
  @RequirePermissions('enquiries.update')
  @ApiOperation({ summary: 'Update enquiry workflow status, priority, or follow-up date (Admin)' })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateEnquiryStatusDto,
    @CurrentUser('userId') userId: string,
  ): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.enquiriesService.updateStatus(id, dto, userId);
    return buildSuccessResponse(data, 'Enquiry status updated successfully');
  }

  @Patch('admin/enquiries/:id/assign')
  @ApiBearerAuth('access-token')
  @RequirePermissions('enquiries.assign')
  @ApiOperation({ summary: 'Assign enquiry to staff user (Admin)' })
  async assign(
    @Param('id') id: string,
    @Body() dto: AssignEnquiryDto,
    @CurrentUser('userId') userId: string,
  ): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.enquiriesService.assign(id, dto, userId);
    return buildSuccessResponse(data, 'Enquiry assigned successfully');
  }

  @Post('admin/enquiries/:id/activities')
  @ApiBearerAuth('access-token')
  @RequirePermissions('enquiries.update')
  @ApiOperation({ summary: 'Add an internal CRM note or activity to an enquiry (Admin)' })
  async addActivity(
    @Param('id') id: string,
    @Body() dto: AddEnquiryActivityDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.enquiriesService.addActivity(id, dto, userId);
    return buildSuccessResponse(data, 'Activity logged successfully');
  }
}
