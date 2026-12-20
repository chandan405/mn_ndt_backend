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
import { IsOptional, IsString } from 'class-validator';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta, buildSuccessResponse } from '../../common/utils/response.util';
import { escapeRegex, toSlug } from '../../common/utils/slug.util';
import {
  Project,
  ProjectCategory,
  ProjectCategoryDocument,
  ProjectDocument,
} from '../../database/schemas';
import { UpdateProjectDto, UpsertProjectDto } from './dto/projects.dto';

class ProjectsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  featured?: string;
}

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(ProjectCategory.name)
    private readonly categoryModel: Model<ProjectCategoryDocument>,
  ) {}

  async findPublic(query: PaginationQueryDto & { featured?: boolean }) {
    const filter: Record<string, unknown> = { isPublished: true, isDeleted: false };
    if (query.featured) filter['isFeatured'] = true;
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [{ title: regex }, { scopeSummary: regex }, { location: regex }];
    }
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.projectModel
        .find(filter)
        .populate('categoryId', 'name slug')
        .populate('industryId', 'name slug')
        .sort({ isFeatured: -1, completionYear: -1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.projectModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findBySlug(slug: string) {
    const item = await this.projectModel
      .findOne({ slug: slug.toLowerCase(), isPublished: true, isDeleted: false })
      .populate('categoryId', 'name slug')
      .populate('industryId', 'name slug')
      .lean();
    if (!item) throw new NotFoundException(`Project '${slug}' not found`);
    return item;
  }

  findCategories() {
    return this.categoryModel.find({ isActive: true }).sort({ name: 1 }).lean();
  }

  async findAdminAll(query: PaginationQueryDto) {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (query.search) {
      filter['title'] = { $regex: escapeRegex(query.search), $options: 'i' };
    }
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.projectModel
        .find(filter)
        .populate('categoryId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.projectModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async create(dto: UpsertProjectDto) {
    const slug = toSlug(dto.slug ?? dto.title);
    const exists = await this.projectModel.findOne({ slug });
    if (exists) throw new ConflictException(`Project slug '${slug}' already exists`);
    return this.projectModel.create({ ...dto, slug });
  }

  async update(id: string, dto: Partial<UpsertProjectDto>) {
    const updated = await this.projectModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Project not found');
    return updated;
  }

  async remove(id: string) {
    const res = await this.projectModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Project not found');
  }
}

@ApiTags('Projects')
@Controller({ version: '1' })
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Public()
  @Get('projects')
  @ApiOperation({ summary: 'List published NDT & inspection case studies / projects' })
  async findPublic(@Query() query: ProjectsQueryDto) {
    const result = await this.projectsService.findPublic({
      ...query,
      featured: query.featured === 'true',
    });
    return buildSuccessResponse(result.items, 'Projects fetched successfully', result.meta);
  }

  @Public()
  @Get('projects/categories')
  @ApiOperation({ summary: 'List project categories' })
  async findCategories() {
    const data = await this.projectsService.findCategories();
    return buildSuccessResponse(data, 'Project categories fetched successfully');
  }

  @Public()
  @Get('projects/:slug')
  @ApiOperation({ summary: 'Get project detail by slug' })
  async findBySlug(@Param('slug') slug: string) {
    const data = await this.projectsService.findBySlug(slug);
    return buildSuccessResponse(data, 'Project fetched successfully');
  }

  @Get('admin/projects')
  @ApiBearerAuth('access-token')
  @RequirePermissions('projects.manage')
  async findAdmin(@Query() query: PaginationQueryDto) {
    const result = await this.projectsService.findAdminAll(query);
    return buildSuccessResponse(result.items, 'Admin projects fetched successfully', result.meta);
  }

  @Post('admin/projects')
  @ApiBearerAuth('access-token')
  @RequirePermissions('projects.manage')
  async create(@Body() dto: UpsertProjectDto) {
    const data = await this.projectsService.create(dto);
    return buildSuccessResponse(data, 'Project created successfully');
  }

  @Patch('admin/projects/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('projects.manage')
  async update(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
    const data = await this.projectsService.update(id, dto);
    return buildSuccessResponse(data, 'Project updated successfully');
  }

  @Delete('admin/projects/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('projects.manage')
  async remove(@Param('id') id: string) {
    await this.projectsService.remove(id);
    return buildSuccessResponse(null, 'Project deleted successfully');
  }
}
