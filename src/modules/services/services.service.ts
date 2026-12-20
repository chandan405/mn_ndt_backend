import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta } from '../../common/utils/response.util';
import { escapeRegex, toSlug } from '../../common/utils/slug.util';
import { Service, ServiceCategory, ServiceDocument } from '../../database/schemas';
import { CreateServiceDto, UpdateServiceDto } from './dto/services.dto';

@Injectable()
export class ServicesService {
  constructor(@InjectModel(Service.name) private readonly serviceModel: Model<ServiceDocument>) {}

  async findPublic(query: PaginationQueryDto & { category?: ServiceCategory }) {
    const filter: Record<string, unknown> = { isPublished: true, isDeleted: false };
    if (query.category) filter['category'] = query.category;
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [{ title: regex }, { shortDescription: regex }];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.serviceModel
        .find(filter)
        .sort({ displayOrder: 1, title: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.serviceModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findBySlug(slug: string) {
    const item = await this.serviceModel
      .findOne({ slug: slug.toLowerCase(), isPublished: true, isDeleted: false })
      .lean();
    if (!item) throw new NotFoundException(`Service '${slug}' not found`);
    return item;
  }

  async findAdminAll(query: PaginationQueryDto) {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (query.search) {
      filter['title'] = { $regex: escapeRegex(query.search), $options: 'i' };
    }
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.serviceModel
        .find(filter)
        .sort({ displayOrder: 1, title: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.serviceModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async create(dto: CreateServiceDto) {
    const slug = toSlug(dto.slug ?? dto.title);
    const exists = await this.serviceModel.findOne({ slug });
    if (exists) throw new ConflictException(`Service slug '${slug}' already exists`);
    return this.serviceModel.create({ ...dto, slug });
  }

  async update(id: string, dto: UpdateServiceDto) {
    const updated = await this.serviceModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Service not found');
    return updated;
  }

  async remove(id: string) {
    const res = await this.serviceModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Service not found');
  }
}
