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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta, buildSuccessResponse } from '../../common/utils/response.util';
import { escapeRegex, toSlug } from '../../common/utils/slug.util';
import { Industry, IndustryDocument } from '../../database/schemas';
import { UpdateIndustryDto, UpsertIndustryDto } from './dto/industries.dto';

@Injectable()
export class IndustriesService {
  constructor(
    @InjectModel(Industry.name) private readonly industryModel: Model<IndustryDocument>,
  ) {}

  async findPublic(query: PaginationQueryDto) {
    const filter: Record<string, unknown> = { isPublished: true, isDeleted: false };
    if (query.search) {
      filter['name'] = { $regex: escapeRegex(query.search), $options: 'i' };
    }
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.industryModel
        .find(filter)
        .sort({ displayOrder: 1, name: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.industryModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findBySlug(slug: string) {
    const item = await this.industryModel
      .findOne({ slug: slug.toLowerCase(), isPublished: true, isDeleted: false })
      .lean();
    if (!item) throw new NotFoundException(`Industry '${slug}' not found`);
    return item;
  }

  findAdminAll() {
    return this.industryModel.find({ isDeleted: false }).sort({ displayOrder: 1, name: 1 }).lean();
  }

  async create(dto: UpsertIndustryDto) {
    const slug = toSlug(dto.slug ?? dto.name);
    const exists = await this.industryModel.findOne({ slug });
    if (exists) throw new ConflictException('Industry slug already exists');
    return this.industryModel.create({ ...dto, slug });
  }

  async update(id: string, dto: Partial<UpsertIndustryDto>) {
    const updated = await this.industryModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Industry not found');
    return updated;
  }

  async remove(id: string) {
    const res = await this.industryModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Industry not found');
  }
}

@ApiTags('Industries')
@Controller({ version: '1' })
export class IndustriesController {
  constructor(private readonly industriesService: IndustriesService) {}

  @Public()
  @Get('industries')
  @ApiOperation({ summary: 'List published industries served by Malla NDT' })
  async findPublic(@Query() query: PaginationQueryDto) {
    const result = await this.industriesService.findPublic(query);
    return buildSuccessResponse(result.items, 'Industries fetched successfully', result.meta);
  }

  @Public()
  @Get('industries/:slug')
  @ApiOperation({ summary: 'Get industry inspection requirements and verified capabilities' })
  async findBySlug(@Param('slug') slug: string) {
    const data = await this.industriesService.findBySlug(slug);
    return buildSuccessResponse(data, 'Industry fetched successfully');
  }

  @Get('admin/industries')
  @ApiBearerAuth('access-token')
  @RequirePermissions('industries.read')
  async findAdmin() {
    const data = await this.industriesService.findAdminAll();
    return buildSuccessResponse(data, 'Admin industries fetched successfully');
  }

  @Post('admin/industries')
  @ApiBearerAuth('access-token')
  @RequirePermissions('industries.create')
  async create(@Body() dto: UpsertIndustryDto) {
    const data = await this.industriesService.create(dto);
    return buildSuccessResponse(data, 'Industry created successfully');
  }

  @Patch('admin/industries/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('industries.update')
  async update(@Param('id') id: string, @Body() dto: UpdateIndustryDto) {
    const data = await this.industriesService.update(id, dto);
    return buildSuccessResponse(data, 'Industry updated successfully');
  }

  @Delete('admin/industries/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('industries.delete')
  async remove(@Param('id') id: string) {
    await this.industriesService.remove(id);
    return buildSuccessResponse(null, 'Industry deleted successfully');
  }
}
