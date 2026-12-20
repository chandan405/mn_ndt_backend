import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta } from '../../common/utils/response.util';
import { escapeRegex } from '../../common/utils/slug.util';
import {
  Enquiry,
  EnquiryActivity,
  EnquiryActivityDocument,
  EnquiryActivityType,
  EnquiryDocument,
  EnquiryStatus,
} from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.module';
import {
  AddEnquiryActivityDto,
  AssignEnquiryDto,
  CreateEnquiryDto,
  UpdateEnquiryStatusDto,
} from './dto/enquiries.dto';

@Injectable()
export class EnquiriesService {
  constructor(
    @InjectModel(Enquiry.name) private readonly enquiryModel: Model<EnquiryDocument>,
    @InjectModel(EnquiryActivity.name)
    private readonly activityModel: Model<EnquiryActivityDocument>,
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
    private readonly auditLogsService: AuditLogsService,
    private readonly configService: ConfigService,
  ) {}

  async submitPublicEnquiry(dto: CreateEnquiryDto, headerIdempotencyKey?: string) {
    const idempotencyKey = (headerIdempotencyKey ?? dto.idempotencyKey)?.trim() || undefined;
    if (idempotencyKey) {
      const existingByKey = await this.enquiryModel
        .findOne({ idempotencyKey, isDeleted: false })
        .select('enquiryNumber status createdAt')
        .lean();
      if (existingByKey) {
        return {
          enquiryNumber: existingByKey.enquiryNumber,
          status: existingByKey.status,
          deduplicated: true,
        };
      }
    }

    // Prevent rapid duplicate submissions (same email + description within 10 minutes)
    const tenMinutesAgo = new Date(Date.now() - 10 * 60_000);
    const duplicate = await this.enquiryModel
      .findOne({
        email: dto.email.trim().toLowerCase(),
        projectDescription: dto.projectDescription.trim(),
        createdAt: { $gte: tenMinutesAgo },
        isDeleted: false,
      })
      .lean();
    if (duplicate) {
      throw new ConflictException({
        message: 'A matching enquiry was already submitted recently',
        errorCode: 'DUPLICATE_ENQUIRY',
      });
    }

    const enquiryNumber = await this.generateEnquiryNumber();

    const created = await this.enquiryModel.create({
      enquiryNumber,
      customerName: dto.customerName.trim(),
      email: dto.email.trim().toLowerCase(),
      phone: dto.phone.trim(),
      companyName: dto.companyName?.trim(),
      industry: dto.industry?.trim(),
      requestedServices: dto.requestedServices,
      projectLocation: dto.projectLocation?.trim(),
      projectDescription: dto.projectDescription.trim(),
      expectedDate: dto.expectedDate ? new Date(dto.expectedDate) : undefined,
      attachmentMediaIds: (dto.attachmentMediaIds ?? []).map((id) => new Types.ObjectId(id)),
      status: EnquiryStatus.NEW,
      source: dto.source,
      idempotencyKey,
      statusHistory: [
        {
          status: EnquiryStatus.NEW,
          notes: 'Submitted via public website',
          changedAt: new Date(),
        },
      ],
    });

    await this.notificationsService.notifyStaff({
      type: 'ENQUIRY_NEW',
      title: `New Enquiry ${enquiryNumber}`,
      message: `${created.customerName} (${created.companyName ?? 'Individual'}) requested ${created.requestedServices.join(', ') || 'NDT Services'}.`,
      link: `/admin/enquiries`,
      metadata: { enquiryId: created._id.toString(), enquiryNumber },
    });

    const adminEmail = this.configService.get<string>(
      'integrations.adminNotificationEmail',
      'abinash.ndtservices@gmail.com',
    );
    await Promise.all([
      this.emailService.sendEmail({
        to: created.email,
        subject: `Malla NDT Enquiry Confirmation — ${enquiryNumber}`,
        templateName: 'enquiry-confirmation',
        html: `<p>Dear ${created.customerName},</p><p>Thank you for contacting Malla NDT Pvt. Ltd. Your enquiry reference number is <strong>${enquiryNumber}</strong>. Our engineering team will review your requirement and respond promptly.</p>`,
        metadata: { enquiryNumber },
      }),
      this.emailService.sendEmail({
        to: adminEmail,
        subject: `[CRM] New Enquiry ${enquiryNumber} — ${created.customerName}`,
        templateName: 'enquiry-admin-alert',
        html: `<p>New enquiry <strong>${enquiryNumber}</strong> received from ${created.customerName} (${created.email}, ${created.phone}).</p><p>Services: ${created.requestedServices.join(', ')}</p>`,
        metadata: { enquiryNumber },
      }),
    ]);

    return {
      enquiryNumber: created.enquiryNumber,
      status: created.status,
      deduplicated: false,
    };
  }

  async findAllAdmin(
    query: PaginationQueryDto & { status?: EnquiryStatus; priority?: string; assignedTo?: string },
  ) {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (query.status) filter['status'] = query.status;
    if (query.priority) filter['priority'] = query.priority;
    if (query.assignedTo) filter['assignedTo'] = new Types.ObjectId(query.assignedTo);
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [
        { enquiryNumber: regex },
        { customerName: regex },
        { email: regex },
        { companyName: regex },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.enquiryModel
        .find(filter)
        .populate('assignedTo', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.enquiryModel.countDocuments(filter),
    ]);

    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findByIdAdmin(id: string): Promise<Record<string, unknown>> {
    const enquiry = await this.enquiryModel
      .findOne({ _id: id, isDeleted: false })
      .populate('assignedTo', 'firstName lastName email')
      .lean();
    if (!enquiry) {
      throw new NotFoundException('Enquiry not found');
    }

    const activities = await this.activityModel
      .find({ enquiryId: enquiry._id })
      .populate('createdBy', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .lean();

    return { ...enquiry, activities };
  }

  async updateStatus(
    id: string,
    dto: UpdateEnquiryStatusDto,
    userId: string,
  ): Promise<Record<string, unknown>> {
    const enquiry = await this.enquiryModel.findOne({ _id: id, isDeleted: false });
    if (!enquiry) throw new NotFoundException('Enquiry not found');

    const prevStatus = enquiry.status;
    enquiry.status = dto.status;
    if (dto.priority) enquiry.priority = dto.priority;
    if (dto.followUpDate) enquiry.followUpDate = new Date(dto.followUpDate);
    enquiry.statusHistory.push({
      status: dto.status,
      changedBy: new Types.ObjectId(userId),
      notes: dto.notes,
      changedAt: new Date(),
    });
    await enquiry.save();

    await this.activityModel.create({
      enquiryId: enquiry._id,
      createdBy: new Types.ObjectId(userId),
      activityType: EnquiryActivityType.STATUS_CHANGE,
      summary: `Status changed from ${prevStatus} to ${dto.status}`,
      details: dto.notes,
      isInternal: true,
    });

    await this.auditLogsService.record({
      userId,
      action: 'ENQUIRY_STATUS_UPDATED',
      resource: 'enquiries',
      resourceId: id,
      changes: { from: prevStatus, to: dto.status },
    });

    return this.findByIdAdmin(id);
  }

  async assign(
    id: string,
    dto: AssignEnquiryDto,
    userId: string,
  ): Promise<Record<string, unknown>> {
    const enquiry = await this.enquiryModel.findOne({ _id: id, isDeleted: false });
    if (!enquiry) throw new NotFoundException('Enquiry not found');

    enquiry.assignedTo = new Types.ObjectId(dto.assignedTo);
    if (enquiry.status === EnquiryStatus.NEW) {
      enquiry.status = EnquiryStatus.ASSIGNED;
      enquiry.statusHistory.push({
        status: EnquiryStatus.ASSIGNED,
        changedBy: new Types.ObjectId(userId),
        notes: dto.notes ?? 'Assigned to staff member',
        changedAt: new Date(),
      });
    }
    await enquiry.save();

    await this.activityModel.create({
      enquiryId: enquiry._id,
      createdBy: new Types.ObjectId(userId),
      activityType: EnquiryActivityType.ASSIGNMENT,
      summary: `Enquiry assigned to user ${dto.assignedTo}`,
      details: dto.notes,
      isInternal: true,
    });

    return this.findByIdAdmin(id);
  }

  async addActivity(id: string, dto: AddEnquiryActivityDto, userId: string) {
    const exists = await this.enquiryModel.exists({ _id: id, isDeleted: false });
    if (!exists) throw new NotFoundException('Enquiry not found');

    return this.activityModel.create({
      enquiryId: new Types.ObjectId(id),
      createdBy: new Types.ObjectId(userId),
      activityType: dto.activityType,
      summary: dto.summary.trim(),
      details: dto.details?.trim(),
      isInternal: true,
    });
  }

  private async generateEnquiryNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `MNDT-ENQ-${year}-`;
    const latest = await this.enquiryModel
      .findOne({ enquiryNumber: { $regex: `^${prefix}` } })
      .sort({ enquiryNumber: -1 })
      .select('enquiryNumber')
      .lean();

    const lastSeq = latest ? Number.parseInt(latest.enquiryNumber.replace(prefix, ''), 10) || 0 : 0;
    const nextSeq = String(lastSeq + 1).padStart(4, '0');
    return `${prefix}${nextSeq}`;
  }
}
