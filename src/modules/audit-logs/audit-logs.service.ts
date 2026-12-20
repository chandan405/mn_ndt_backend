import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta } from '../../common/utils/response.util';
import { AuditLog, AuditLogDocument } from '../../database/schemas';

export interface RecordAuditInput {
  userId?: string;
  userEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  ipAddress?: string;
  userAgent?: string;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectModel(AuditLog.name) private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async record(input: RecordAuditInput): Promise<AuditLogDocument> {
    return this.auditLogModel.create({
      ...input,
      userId: input.userId ? new Types.ObjectId(input.userId) : undefined,
    });
  }

  async findAll(query: PaginationQueryDto & { resource?: string; action?: string }) {
    const filter: Record<string, unknown> = {};
    if (query.resource) {
      filter['resource'] = query.resource;
    }
    if (query.action) {
      filter['action'] = query.action;
    }
    if (query.search) {
      filter['$or'] = [
        { userEmail: { $regex: query.search, $options: 'i' } },
        { resource: { $regex: query.search, $options: 'i' } },
        { action: { $regex: query.search, $options: 'i' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.auditLogModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      this.auditLogModel.countDocuments(filter),
    ]);

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }
}
