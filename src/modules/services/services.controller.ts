import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { ServiceCategory } from '../../database/schemas';
import { CreateServiceDto, UpdateServiceDto } from './dto/services.dto';
import { ServicesService } from './services.service';

class ServicesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ServiceCategory })
  @IsOptional()
  @IsEnum(ServiceCategory)
  category?: ServiceCategory;
}

@ApiTags('Services')
@Controller({ version: '1' })
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Public()
  @Get('services')
  @ApiOperation({ summary: 'List published Consultancy and Third Party Inspection services' })
  async findPublic(@Query() query: ServicesQueryDto) {
    const result = await this.servicesService.findPublic(query);
    return buildSuccessResponse(result.items, 'Services fetched successfully', result.meta);
  }

  @Public()
  @Get('services/:slug')
  @ApiOperation({ summary: 'Get service detail by slug' })
  async findBySlug(@Param('slug') slug: string) {
    const data = await this.servicesService.findBySlug(slug);
    return buildSuccessResponse(data, 'Service fetched successfully');
  }

  @Get('admin/services')
  @ApiBearerAuth('access-token')
  @RequirePermissions('services.read')
  async findAdmin(@Query() query: PaginationQueryDto) {
    const result = await this.servicesService.findAdminAll(query);
    return buildSuccessResponse(result.items, 'Admin services fetched successfully', result.meta);
  }

  @Post('admin/services')
  @ApiBearerAuth('access-token')
  @RequirePermissions('services.create')
  async create(@Body() dto: CreateServiceDto) {
    const data = await this.servicesService.create(dto);
    return buildSuccessResponse(data, 'Service created successfully');
  }

  @Patch('admin/services/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('services.update')
  async update(@Param('id') id: string, @Body() dto: UpdateServiceDto) {
    const data = await this.servicesService.update(id, dto);
    return buildSuccessResponse(data, 'Service updated successfully');
  }

  @Delete('admin/services/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('services.delete')
  async remove(@Param('id') id: string) {
    await this.servicesService.remove(id);
    return buildSuccessResponse(null, 'Service deleted successfully');
  }
}
