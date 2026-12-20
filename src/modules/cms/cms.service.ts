import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { toSlug } from '../../common/utils/slug.util';
import {
  Page,
  PageDocument,
  PageStatus,
  SeoMetadata,
  SeoMetadataDocument,
} from '../../database/schemas';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreatePageDto, UpdatePageDto, UpsertSeoDto } from './dto/cms.dto';

@Injectable()
export class CmsService {
  constructor(
    @InjectModel(Page.name) private readonly pageModel: Model<PageDocument>,
    @InjectModel(SeoMetadata.name) private readonly seoModel: Model<SeoMetadataDocument>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getPublicPageBySlug(slug: string) {
    const page = await this.pageModel
      .findOne({ slug: slug.toLowerCase(), status: PageStatus.PUBLISHED, isDeleted: false })
      .populate('seoId')
      .lean();
    if (!page) {
      throw new NotFoundException(`Page '${slug}' not found`);
    }
    return page;
  }

  async getSeoForRoute(routePath: string) {
    const normalized = routePath.toLowerCase().trim() || '/';
    return this.seoModel.findOne({ routePath: normalized }).lean();
  }

  async listAdminPages() {
    return this.pageModel.find({ isDeleted: false }).sort({ slug: 1 }).lean();
  }

  async createPage(dto: CreatePageDto, userId: string) {
    const slug = toSlug(dto.slug);
    const exists = await this.pageModel.findOne({ slug });
    if (exists) {
      throw new ConflictException(`Page slug '${slug}' already exists`);
    }
    const created = await this.pageModel.create({
      ...dto,
      slug,
      updatedBy: new Types.ObjectId(userId),
    });
    await this.auditLogsService.record({
      userId,
      action: 'PAGE_CREATED',
      resource: 'pages',
      resourceId: created._id.toString(),
    });
    return created;
  }

  async updatePage(id: string, dto: UpdatePageDto, userId: string) {
    const updated = await this.pageModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: { ...dto, updatedBy: new Types.ObjectId(userId) } },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException('CMS page not found');
    }
    await this.auditLogsService.record({
      userId,
      action: 'PAGE_UPDATED',
      resource: 'pages',
      resourceId: id,
    });
    return updated;
  }

  async listAdminSeo() {
    return this.seoModel.find().sort({ routePath: 1 }).lean();
  }

  async upsertSeo(dto: UpsertSeoDto, userId: string) {
    const routePath = dto.routePath.toLowerCase().trim();
    const updated = await this.seoModel
      .findOneAndUpdate({ routePath }, { $set: { ...dto, routePath } }, { upsert: true, new: true })
      .lean();
    await this.auditLogsService.record({
      userId,
      action: 'SEO_UPSERTED',
      resource: 'seo_metadata',
      resourceId: updated._id.toString(),
    });
    return updated;
  }
}
