import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { mkdirSync, writeFileSync } from 'fs';
import { Model, Types } from 'mongoose';
import { extname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta, buildSuccessResponse } from '../../common/utils/response.util';
import {
  MalwareScanStatus,
  MediaAsset,
  MediaAssetDocument,
  MediaCategory,
  StorageProvider,
} from '../../database/schemas';
import { StorageService } from '../../integrations/storage/storage.service';
import { PresignUploadDto } from './dto/media.dto';

class MediaQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: MediaCategory })
  @IsOptional()
  @IsEnum(MediaCategory)
  category?: MediaCategory;
}

@Injectable()
export class MediaService {
  constructor(
    @InjectModel(MediaAsset.name) private readonly mediaModel: Model<MediaAssetDocument>,
    private readonly storageService: StorageService,
  ) {}

  async createPresignedUpload(dto: PresignUploadDto, userId?: string) {
    const presigned = await this.storageService.createPresignedUpload(
      dto.category,
      dto.originalName,
      dto.mimeType,
      dto.sizeBytes,
    );

    const isPublicAsset = ![MediaCategory.TRAINING_DOC, MediaCategory.ENQUIRY_ATTACHMENT].includes(
      dto.category,
    );

    const asset = await this.mediaModel.create({
      fileName: presigned.key.split('/').pop() ?? dto.originalName,
      originalName: dto.originalName,
      mimeType: dto.mimeType,
      sizeBytes: dto.sizeBytes,
      storageProvider: StorageProvider.S3,
      bucketOrFolder: presigned.bucket,
      key: presigned.key,
      url: presigned.publicUrl,
      category: dto.category,
      altText: dto.altText,
      uploadedBy: userId ? new Types.ObjectId(userId) : undefined,
      isPublic: isPublicAsset,
      scanStatus: MalwareScanStatus.PENDING,
    });

    return {
      asset,
      uploadUrl: presigned.uploadUrl,
      expiresInSeconds: presigned.expiresInSeconds,
    };
  }

  async uploadLocalAsset(
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer } | undefined,
    category: MediaCategory,
    altText?: string,
    userId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('File payload is required');
    }
    this.storageService.validateFileMetadata(file.mimetype, file.size);

    const folder = category.toLowerCase();
    const uploadDir = join(process.cwd(), 'uploads', folder);
    mkdirSync(uploadDir, { recursive: true });

    const safeExt = extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '') || '.bin';
    const fileName = `${uuidv4()}${safeExt}`;
    writeFileSync(join(uploadDir, fileName), file.buffer);

    const key = `${folder}/${fileName}`;
    const url = `/uploads/${key}`;

    return this.mediaModel.create({
      fileName,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      storageProvider: StorageProvider.S3,
      bucketOrFolder: 'local-uploads',
      key,
      url,
      category,
      altText,
      uploadedBy: userId ? new Types.ObjectId(userId) : undefined,
      isPublic: true,
      scanStatus: MalwareScanStatus.CLEAN,
    });
  }

  async findAll(query: PaginationQueryDto & { category?: MediaCategory }) {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (query.category) filter['category'] = query.category;
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.mediaModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      this.mediaModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async getSignedDownload(id: string) {
    const asset = await this.mediaModel.findOne({ _id: id, isDeleted: false }).lean();
    if (!asset) throw new NotFoundException('Media asset not found');
    const downloadUrl = await this.storageService.createPresignedDownload(asset.key);
    return { asset, downloadUrl };
  }

  async remove(id: string) {
    const res = await this.mediaModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date() } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Media asset not found');
  }
}

@ApiTags('Media Library')
@Controller({ version: '1' })
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('admin/media/presign')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  @ApiOperation({ summary: 'Generate presigned S3 upload URL and register media asset (Admin)' })
  async presignAdmin(@Body() dto: PresignUploadDto, @CurrentUser('userId') userId: string) {
    const data = await this.mediaService.createPresignedUpload(dto, userId);
    return buildSuccessResponse(data, 'Presigned upload URL generated successfully');
  }

  @Post('admin/media/upload')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Direct file upload for local development / instant asset preview' })
  async uploadDirect(
    @UploadedFile()
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer } | undefined,
    @Body('category') category: MediaCategory = MediaCategory.SERVICE,
    @Body('altText') altText?: string,
    @CurrentUser('userId') userId?: string,
  ) {
    const data = await this.mediaService.uploadLocalAsset(file, category, altText, userId);
    return buildSuccessResponse(data, 'File uploaded successfully');
  }

  @Public()
  @Post('public/media/presign-training-doc')
  @ApiOperation({ summary: 'Generate presigned upload URL for candidate training document' })
  async presignTrainingDoc(@Body() dto: PresignUploadDto) {
    const data = await this.mediaService.createPresignedUpload({
      ...dto,
      category: MediaCategory.TRAINING_DOC,
    });
    return buildSuccessResponse(data, 'Presigned training document upload URL generated');
  }

  @Get('admin/media')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  async findAll(@Query() query: MediaQueryDto) {
    const result = await this.mediaService.findAll(query);
    return buildSuccessResponse(result.items, 'Media assets fetched successfully', result.meta);
  }

  @Get('admin/media/:id/download')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  async getDownload(@Param('id') id: string) {
    const data = await this.mediaService.getSignedDownload(id);
    return buildSuccessResponse(data, 'Download URL generated successfully');
  }

  @Delete('admin/media/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('media.manage')
  async remove(@Param('id') id: string) {
    await this.mediaService.remove(id);
    return buildSuccessResponse(null, 'Media asset deleted successfully');
  }
}
