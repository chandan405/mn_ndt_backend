import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ApiSuccessResponse } from '../../common/dto/api-response.dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta, buildSuccessResponse } from '../../common/utils/response.util';
import { escapeRegex, toSlug } from '../../common/utils/slug.util';
import { NdtCategory, NdtService, NdtServiceDocument } from '../../database/schemas';
import { CreateNdtServiceDto, UpdateNdtServiceDto } from './dto/ndt.dto';

@Injectable()
export class NdtServicesService {
  constructor(@InjectModel(NdtService.name) private readonly ndtModel: Model<NdtServiceDocument>) {}

  async findPublic(query: PaginationQueryDto & { category?: NdtCategory }) {
    const filter: Record<string, unknown> = {
      isPublished: true,
      isVerified: true,
      isDeleted: false,
    };
    if (query.category) filter['category'] = query.category;
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [{ title: regex }, { code: regex }, { introduction: regex }];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.ndtModel
        .find(filter)
        .sort({ displayOrder: 1, title: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.ndtModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findBySlug(slug: string): Promise<Record<string, unknown>> {
    const item = await this.ndtModel
      .findOne({ slug: slug.toLowerCase(), isPublished: true, isVerified: true, isDeleted: false })
      .lean();
    if (!item) throw new NotFoundException(`NDT service '${slug}' not found`);

    const related = await this.ndtModel
      .find({
        category: item.category,
        _id: { $ne: item._id },
        isPublished: true,
        isVerified: true,
        isDeleted: false,
      })
      .sort({ displayOrder: 1 })
      .limit(4)
      .select('code slug title category introduction heroImageUrl')
      .lean();

    return { ...item, relatedServices: related };
  }

  async findAdminAll(query: PaginationQueryDto) {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [{ title: regex }, { code: regex }];
    }
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.ndtModel.find(filter).sort({ displayOrder: 1 }).skip(skip).limit(query.limit).lean(),
      this.ndtModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async create(dto: CreateNdtServiceDto) {
    const code = dto.code.trim().toUpperCase();
    const slug = toSlug(dto.slug ?? dto.title);
    const exists = await this.ndtModel.findOne({ $or: [{ code }, { slug }] });
    if (exists) throw new ConflictException('NDT service with this code or slug already exists');
    return this.ndtModel.create({ ...dto, code, slug });
  }

  async update(id: string, dto: UpdateNdtServiceDto) {
    const updated = await this.ndtModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('NDT service not found');
    return updated;
  }

  async remove(id: string) {
    const res = await this.ndtModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('NDT service not found');
  }
}

class NdtQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: NdtCategory })
  @IsOptional()
  @IsEnum(NdtCategory)
  category?: NdtCategory;
}

@ApiTags('NDT Services')
@Controller({ version: '1' })
export class NdtServicesController {
  constructor(private readonly ndtService: NdtServicesService) {}

  @Public()
  @Get('ndt-services')
  @ApiOperation({
    summary: 'List published NDT services (Conventional, Advanced, Civil, Condition Monitoring)',
  })
  async findPublic(@Query() query: NdtQueryDto) {
    const result = await this.ndtService.findPublic(query);
    return buildSuccessResponse(result.items, 'NDT services fetched successfully', result.meta);
  }

  @Public()
  @Get('ndt-services/:slug')
  @ApiOperation({ summary: 'Get NDT service detail by slug including related services' })
  async findBySlug(
    @Param('slug') slug: string,
  ): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.ndtService.findBySlug(slug);
    return buildSuccessResponse(data, 'NDT service fetched successfully');
  }

  @Get('admin/ndt-services')
  @ApiBearerAuth('access-token')
  @RequirePermissions('ndt.read')
  async findAdmin(@Query() query: PaginationQueryDto) {
    const result = await this.ndtService.findAdminAll(query);
    return buildSuccessResponse(
      result.items,
      'Admin NDT services fetched successfully',
      result.meta,
    );
  }

  @Post('admin/ndt-services')
  @ApiBearerAuth('access-token')
  @RequirePermissions('ndt.create')
  async create(@Body() dto: CreateNdtServiceDto) {
    const data = await this.ndtService.create(dto);
    return buildSuccessResponse(data, 'NDT service created successfully');
  }

  @Patch('admin/ndt-services/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('ndt.update')
  async update(@Param('id') id: string, @Body() dto: UpdateNdtServiceDto) {
    const data = await this.ndtService.update(id, dto);
    return buildSuccessResponse(data, 'NDT service updated successfully');
  }

  @Delete('admin/ndt-services/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('ndt.delete')
  async remove(@Param('id') id: string) {
    await this.ndtService.remove(id);
    return buildSuccessResponse(null, 'NDT service deleted successfully');
  }
}
