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
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta, buildSuccessResponse } from '../../common/utils/response.util';
import { escapeRegex, toSlug } from '../../common/utils/slug.util';
import { GalleryCategory, GalleryItem, GalleryItemDocument } from '../../database/schemas';
import { UpdateGalleryItemDto, UpsertGalleryItemDto } from './dto/gallery.dto';

class GalleryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: GalleryCategory })
  @IsOptional()
  @IsEnum(GalleryCategory)
  category?: GalleryCategory;
}

@Injectable()
export class GalleryService {
  constructor(
    @InjectModel(GalleryItem.name) private readonly galleryModel: Model<GalleryItemDocument>,
  ) {}

  async findPublic(query: PaginationQueryDto & { category?: GalleryCategory }) {
    if (query.category === GalleryCategory.MACHINES) {
      return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
    }
    const filter: Record<string, unknown> = {
      isPublished: true,
      isDeleted: false,
      category: query.category ?? { $ne: GalleryCategory.MACHINES },
    };
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [{ title: regex }, { description: regex }, { location: regex }];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.galleryModel
        .find(filter)
        .sort({ isFeatured: -1, displayOrder: 1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.galleryModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findAdminAll(query: PaginationQueryDto & { category?: GalleryCategory }) {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (query.category) filter['category'] = query.category;
    if (query.search) {
      filter['title'] = { $regex: escapeRegex(query.search), $options: 'i' };
    }
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.galleryModel
        .find(filter)
        .sort({ displayOrder: 1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.galleryModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async create(dto: UpsertGalleryItemDto) {
    const slug = toSlug(dto.slug ?? `${dto.title}-${Date.now()}`);
    const exists = await this.galleryModel.findOne({ slug });
    if (exists) throw new ConflictException('Gallery item slug already exists');
    return this.galleryModel.create({
      ...dto,
      slug,
      capturedDate: dto.capturedDate ? new Date(dto.capturedDate) : undefined,
    });
  }

  async update(id: string, dto: Partial<UpsertGalleryItemDto>) {
    const updated = await this.galleryModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Gallery item not found');
    return updated;
  }

  async remove(id: string) {
    const res = await this.galleryModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Gallery item not found');
  }
}

@ApiTags('Gallery')
@Controller({ version: '1' })
export class GalleryController {
  constructor(private readonly galleryService: GalleryService) {}

  @Public()
  @Get('gallery')
  @ApiOperation({ summary: 'List published gallery items (Training, Machines, Events, Services)' })
  async findPublic(@Query() query: GalleryQueryDto) {
    const result = await this.galleryService.findPublic(query);
    return buildSuccessResponse(result.items, 'Gallery items fetched successfully', result.meta);
  }

  @Get('admin/gallery')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  async findAdmin(@Query() query: GalleryQueryDto) {
    const result = await this.galleryService.findAdminAll(query);
    return buildSuccessResponse(
      result.items,
      'Admin gallery items fetched successfully',
      result.meta,
    );
  }

  @Post('admin/gallery')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  async create(@Body() dto: UpsertGalleryItemDto) {
    const data = await this.galleryService.create(dto);
    return buildSuccessResponse(data, 'Gallery item added successfully');
  }

  @Patch('admin/gallery/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  async update(@Param('id') id: string, @Body() dto: UpdateGalleryItemDto) {
    const data = await this.galleryService.update(id, dto);
    return buildSuccessResponse(data, 'Gallery item updated successfully');
  }

  @Delete('admin/gallery/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  async remove(@Param('id') id: string) {
    await this.galleryService.remove(id);
    return buildSuccessResponse(null, 'Gallery item removed successfully');
  }
}
