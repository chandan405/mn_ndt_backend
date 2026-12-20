import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta } from '../../common/utils/response.util';
import { escapeRegex, toSlug } from '../../common/utils/slug.util';
import {
  TrainingBatch,
  TrainingBatchDocument,
  TrainingBatchStatus,
  TrainingCourse,
  TrainingCourseDocument,
  TrainingDocument,
  TrainingDocumentRecord,
  TrainingRegistration,
  TrainingRegistrationDocument,
  TrainingRegistrationStatus,
} from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.module';
import {
  AdminCreateTrainingRegistrationDto,
  AdminUpdateTrainingRegistrationDto,
  CreateTrainingBatchDto,
  CreateTrainingCourseDto,
  CreateTrainingRegistrationDto,
  ReviewTrainingRegistrationDto,
} from './dto/training.dto';

@Injectable()
export class TrainingService {
  constructor(
    @InjectModel(TrainingCourse.name)
    private readonly courseModel: Model<TrainingCourseDocument>,
    @InjectModel(TrainingBatch.name)
    private readonly batchModel: Model<TrainingBatchDocument>,
    @InjectModel(TrainingRegistration.name)
    private readonly registrationModel: Model<TrainingRegistrationDocument>,
    @InjectModel(TrainingDocument.name)
    private readonly documentModel: Model<TrainingDocumentRecord>,
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  findPublicCourses() {
    return this.courseModel.find({ isPublished: true, isDeleted: false }).sort({ code: 1 }).lean();
  }

  async findCourseBySlug(slug: string): Promise<Record<string, unknown>> {
    const course = await this.courseModel
      .findOne({ slug: slug.toLowerCase(), isPublished: true, isDeleted: false })
      .lean();
    if (!course) throw new NotFoundException(`Training course '${slug}' not found`);

    const batches = await this.batchModel
      .find({
        courseId: course._id,
        isPublished: true,
        status: { $in: [TrainingBatchStatus.OPEN, TrainingBatchStatus.UPCOMING] },
      })
      .sort({ startDate: 1 })
      .lean();

    return { ...course, batches };
  }

  findPublicBatches(courseId?: string) {
    const filter: Record<string, unknown> = {
      isPublished: true,
      status: { $ne: TrainingBatchStatus.CANCELLED },
    };
    if (courseId) filter['courseId'] = new Types.ObjectId(courseId);
    return this.batchModel
      .find(filter)
      .populate('courseId', 'code slug title methodCode level durationDays')
      .sort({ startDate: 1 })
      .lean();
  }

  async registerCandidate(dto: CreateTrainingRegistrationDto) {
    if (!dto.disclaimerAccepted) {
      throw new BadRequestException({
        message: 'Candidate must acknowledge the training and examination terms',
        errorCode: 'DISCLAIMER_REQUIRED',
      });
    }

    const [course, batch] = await Promise.all([
      this.courseModel.findOne({ _id: dto.courseId, isPublished: true, isDeleted: false }).lean(),
      this.batchModel.findOne({ _id: dto.batchId, isPublished: true }).lean(),
    ]);

    if (!course) throw new NotFoundException('Selected training course not found');
    if (!batch || batch.courseId.toString() !== course._id.toString()) {
      throw new BadRequestException('Selected batch does not belong to the chosen course');
    }
    if (
      batch.status !== TrainingBatchStatus.OPEN &&
      batch.status !== TrainingBatchStatus.UPCOMING
    ) {
      throw new BadRequestException('Selected batch is not open for registration');
    }
    if (batch.enrolledCount >= batch.capacity) {
      throw new ConflictException('Selected training batch is full');
    }

    const email = dto.email.trim().toLowerCase();
    const existingDup = await this.registrationModel.findOne({
      batchId: batch._id,
      email,
      status: { $nin: [TrainingRegistrationStatus.REJECTED, TrainingRegistrationStatus.CANCELLED] },
    });
    if (existingDup) {
      throw new ConflictException({
        message: 'You already have an active registration for this batch',
        errorCode: 'DUPLICATE_REGISTRATION',
      });
    }

    const registrationNumber = await this.generateRegistrationNumber();
    const created = await this.registrationModel.create({
      registrationNumber,
      courseId: course._id,
      batchId: batch._id,
      candidateName: dto.candidateName.trim(),
      email,
      phone: dto.phone.trim(),
      dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
      companyOrOrganization: dto.companyOrOrganization?.trim(),
      highestQualification: dto.highestQualification.trim(),
      ndtExperienceYears: dto.ndtExperienceYears ?? 0,
      address: dto.address?.trim(),
      city: dto.city?.trim(),
      state: dto.state?.trim(),
      status: TrainingRegistrationStatus.SUBMITTED,
      disclaimerAccepted: true,
      statusHistory: [
        {
          status: TrainingRegistrationStatus.SUBMITTED,
          notes: 'Registration submitted by candidate',
          changedAt: new Date(),
        },
      ],
    });

    if (dto.documents && dto.documents.length > 0) {
      const docRecords = await this.documentModel.insertMany(
        dto.documents.map((doc) => ({
          registrationId: created._id,
          mediaAssetId: new Types.ObjectId(doc.mediaAssetId),
          documentType: doc.documentType,
          originalFileName: doc.originalFileName,
        })),
      );
      created.documentIds = docRecords.map((d) => d._id);
      await created.save();
    }

    await this.notificationsService.notifyStaff({
      type: 'TRAINING_REGISTRATION',
      title: `New Training Registration ${registrationNumber}`,
      message: `${created.candidateName} applied for ${course.title} (${batch.batchCode}).`,
      link: '/admin/training/registrations',
    });

    await this.emailService.sendEmail({
      to: created.email,
      subject: `Malla NDT Training Registration Received — ${registrationNumber}`,
      templateName: 'training-registration-submitted',
      html: `<p>Dear ${created.candidateName},</p><p>Your registration <strong>${registrationNumber}</strong> for <strong>${course.title}</strong> (${batch.batchCode}) has been received and is pending administrative review. Note that training registration does not automatically guarantee certification; qualification requires passing applicable examinations.</p>`,
      metadata: { registrationNumber },
    });

    return {
      registrationNumber: created.registrationNumber,
      status: created.status,
      courseTitle: course.title,
      batchCode: batch.batchCode,
    };
  }

  // Admin methods
  findAdminCourses() {
    return this.courseModel.find({ isDeleted: false }).sort({ code: 1 }).lean();
  }

  async createCourse(dto: CreateTrainingCourseDto) {
    const code = dto.code.trim().toUpperCase();
    const slug = toSlug(dto.slug ?? dto.title);
    const exists = await this.courseModel.findOne({ $or: [{ code }, { slug }] });
    if (exists) throw new ConflictException('Training course code or slug already exists');
    return this.courseModel.create({ ...dto, code, slug });
  }

  async updateCourse(id: string, dto: Partial<CreateTrainingCourseDto>) {
    const existing = await this.courseModel.findOne({ _id: id, isDeleted: false });
    if (!existing) throw new NotFoundException('Training course not found');

    const updatePayload: Record<string, unknown> = { ...dto };
    if (dto.code !== undefined) {
      const code = dto.code.trim().toUpperCase();
      const dupCode = await this.courseModel.findOne({ code, _id: { $ne: existing._id } });
      if (dupCode) throw new ConflictException('Training course code already exists');
      updatePayload['code'] = code;
    }
    if (dto.slug !== undefined || dto.title !== undefined) {
      const slug = toSlug(dto.slug ?? dto.title ?? existing.title);
      const dupSlug = await this.courseModel.findOne({ slug, _id: { $ne: existing._id } });
      if (dupSlug) throw new ConflictException('Training course slug already exists');
      updatePayload['slug'] = slug;
    }

    const updated = await this.courseModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: updatePayload }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Training course not found');
    return updated;
  }

  async deleteCourse(id: string): Promise<void> {
    const course = await this.courseModel.findOne({ _id: id, isDeleted: false });
    if (!course) throw new NotFoundException('Training course not found');

    const batchesCount = await this.batchModel.countDocuments({ courseId: course._id });
    if (batchesCount > 0) {
      throw new BadRequestException(
        `Cannot delete course ${course.code} while ${batchesCount} training batch(es) reference it`,
      );
    }

    await this.courseModel.updateOne(
      { _id: course._id },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
  }

  findAdminBatches() {
    return this.batchModel.find().populate('courseId', 'code title').sort({ startDate: -1 }).lean();
  }

  async createBatch(dto: CreateTrainingBatchDto) {
    const batchCode = dto.batchCode.trim().toUpperCase();
    const exists = await this.batchModel.findOne({ batchCode });
    if (exists) throw new ConflictException(`Batch code ${batchCode} already exists`);

    const course = await this.courseModel.findOne({ _id: dto.courseId, isDeleted: false }).lean();
    if (!course) throw new NotFoundException('Selected training course not found');

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (endDate.getTime() < startDate.getTime()) {
      throw new BadRequestException('End date must be on or after start date');
    }

    const created = await this.batchModel.create({
      ...dto,
      batchCode,
      courseId: course._id,
      startDate,
      endDate,
    });
    return this.batchModel.findById(created._id).populate('courseId', 'code title').lean();
  }

  async updateBatch(id: string, dto: Partial<CreateTrainingBatchDto>) {
    const existing = await this.batchModel.findById(id);
    if (!existing) throw new NotFoundException('Training batch not found');

    const updatePayload: Record<string, unknown> = {};
    if (dto.batchCode !== undefined) {
      const batchCode = dto.batchCode.trim().toUpperCase();
      const dup = await this.batchModel.findOne({ batchCode, _id: { $ne: existing._id } });
      if (dup) throw new ConflictException(`Batch code ${batchCode} already exists`);
      updatePayload['batchCode'] = batchCode;
    }
    if (dto.courseId !== undefined) {
      const course = await this.courseModel.findOne({ _id: dto.courseId, isDeleted: false }).lean();
      if (!course) throw new NotFoundException('Selected training course not found');
      updatePayload['courseId'] = course._id;
    }
    if (dto.locationName !== undefined) updatePayload['locationName'] = dto.locationName.trim();
    if (dto.mode !== undefined) updatePayload['mode'] = dto.mode;
    if (dto.status !== undefined) updatePayload['status'] = dto.status;
    if (dto.isPublished !== undefined) updatePayload['isPublished'] = dto.isPublished;

    const nextStart = dto.startDate ? new Date(dto.startDate) : existing.startDate;
    const nextEnd = dto.endDate ? new Date(dto.endDate) : existing.endDate;
    if (nextEnd.getTime() < nextStart.getTime()) {
      throw new BadRequestException('End date must be on or after start date');
    }
    if (dto.startDate !== undefined) updatePayload['startDate'] = nextStart;
    if (dto.endDate !== undefined) updatePayload['endDate'] = nextEnd;

    if (dto.capacity !== undefined) {
      if (dto.capacity < existing.enrolledCount) {
        throw new BadRequestException(
          `Capacity cannot be less than currently enrolled count (${existing.enrolledCount})`,
        );
      }
      updatePayload['capacity'] = dto.capacity;
    }

    const updated = await this.batchModel
      .findByIdAndUpdate(id, { $set: updatePayload }, { new: true })
      .populate('courseId', 'code title')
      .lean();
    if (!updated) throw new NotFoundException('Training batch not found');
    return updated;
  }

  async deleteBatch(id: string): Promise<void> {
    const batch = await this.batchModel.findById(id);
    if (!batch) throw new NotFoundException('Training batch not found');

    const regCount = await this.registrationModel.countDocuments({ batchId: batch._id });
    if (regCount > 0) {
      throw new BadRequestException(
        `Cannot delete batch ${batch.batchCode} while ${regCount} candidate registration(s) exist`,
      );
    }

    await this.batchModel.deleteOne({ _id: batch._id });
  }

  async createAdminRegistration(dto: AdminCreateTrainingRegistrationDto, userId: string) {
    const [course, batch] = await Promise.all([
      this.courseModel.findOne({ _id: dto.courseId, isDeleted: false }).lean(),
      this.batchModel.findById(dto.batchId).lean(),
    ]);
    if (!course) throw new NotFoundException('Selected training course not found');
    if (!batch || batch.courseId.toString() !== course._id.toString()) {
      throw new BadRequestException('Selected batch does not belong to the chosen course');
    }

    const email = dto.email.trim().toLowerCase();
    const existingDup = await this.registrationModel.findOne({
      batchId: batch._id,
      email,
      status: { $nin: [TrainingRegistrationStatus.REJECTED, TrainingRegistrationStatus.CANCELLED] },
    });
    if (existingDup) {
      throw new ConflictException('Candidate already has an active registration for this batch');
    }

    const targetStatus = dto.status ?? TrainingRegistrationStatus.SUBMITTED;
    if (targetStatus === TrainingRegistrationStatus.CONFIRMED) {
      const updatedBatch = await this.batchModel.findOneAndUpdate(
        { _id: batch._id, $expr: { $lt: ['$enrolledCount', '$capacity'] } },
        { $inc: { enrolledCount: 1 } },
        { new: true },
      );
      if (!updatedBatch) {
        throw new ConflictException('Training batch has reached maximum capacity');
      }
      if (updatedBatch.enrolledCount >= updatedBatch.capacity) {
        updatedBatch.status = TrainingBatchStatus.FULL;
        await updatedBatch.save();
      }
    }

    const registrationNumber = await this.generateRegistrationNumber();
    const created = await this.registrationModel.create({
      registrationNumber,
      courseId: course._id,
      batchId: batch._id,
      candidateName: dto.candidateName.trim(),
      email,
      phone: dto.phone.trim(),
      dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
      companyOrOrganization: dto.companyOrOrganization?.trim(),
      highestQualification: dto.highestQualification.trim(),
      ndtExperienceYears: dto.ndtExperienceYears ?? 0,
      address: dto.address?.trim(),
      city: dto.city?.trim(),
      state: dto.state?.trim(),
      status: targetStatus,
      reviewedBy:
        targetStatus !== TrainingRegistrationStatus.SUBMITTED
          ? new Types.ObjectId(userId)
          : undefined,
      reviewNotes: dto.reviewNotes?.trim(),
      confirmedAt: targetStatus === TrainingRegistrationStatus.CONFIRMED ? new Date() : undefined,
      disclaimerAccepted: true,
      statusHistory: [
        {
          status: targetStatus,
          changedBy: new Types.ObjectId(userId),
          notes: dto.reviewNotes?.trim() || 'Created by administrator',
          changedAt: new Date(),
        },
      ],
    });

    await this.auditLogsService.record({
      userId,
      action: 'TRAINING_REGISTRATION_CREATED_BY_ADMIN',
      resource: 'training_registrations',
      resourceId: created._id.toString(),
      changes: { registrationNumber, status: targetStatus },
    });

    return this.registrationModel
      .findById(created._id)
      .populate('courseId', 'code title')
      .populate('batchId', 'batchCode startDate locationName')
      .lean();
  }

  async updateAdminRegistration(
    id: string,
    dto: AdminUpdateTrainingRegistrationDto,
    userId: string,
  ) {
    const existing = await this.registrationModel.findById(id);
    if (!existing) throw new NotFoundException('Training registration not found');

    const prevStatus = existing.status;
    const prevBatchId = existing.batchId.toString();
    const nextCourseId = dto.courseId ?? existing.courseId.toString();
    const nextBatchId = dto.batchId ?? prevBatchId;
    const nextStatus = dto.status ?? prevStatus;

    if (dto.courseId || dto.batchId) {
      const [course, batch] = await Promise.all([
        this.courseModel.findOne({ _id: nextCourseId, isDeleted: false }).lean(),
        this.batchModel.findById(nextBatchId).lean(),
      ]);
      if (!course) throw new NotFoundException('Selected training course not found');
      if (!batch || batch.courseId.toString() !== course._id.toString()) {
        throw new BadRequestException('Selected batch does not belong to the chosen course');
      }
      existing.courseId = course._id;
      existing.batchId = batch._id;
    }

    if (dto.candidateName !== undefined) existing.candidateName = dto.candidateName.trim();
    if (dto.email !== undefined) existing.email = dto.email.trim().toLowerCase();
    if (dto.phone !== undefined) existing.phone = dto.phone.trim();
    if (dto.dateOfBirth !== undefined) {
      existing.dateOfBirth = dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined;
    }
    if (dto.companyOrOrganization !== undefined) {
      existing.companyOrOrganization = dto.companyOrOrganization.trim();
    }
    if (dto.highestQualification !== undefined) {
      existing.highestQualification = dto.highestQualification.trim();
    }
    if (dto.ndtExperienceYears !== undefined) {
      existing.ndtExperienceYears = dto.ndtExperienceYears;
    }
    if (dto.address !== undefined) existing.address = dto.address.trim();
    if (dto.city !== undefined) existing.city = dto.city.trim();
    if (dto.state !== undefined) existing.state = dto.state.trim();
    if (dto.reviewNotes !== undefined) existing.reviewNotes = dto.reviewNotes.trim();

    const wasConfirmed = prevStatus === TrainingRegistrationStatus.CONFIRMED;
    const willBeConfirmed = nextStatus === TrainingRegistrationStatus.CONFIRMED;
    const batchChanged = prevBatchId !== nextBatchId;

    if (wasConfirmed && (!willBeConfirmed || batchChanged)) {
      await this.batchModel.updateOne(
        { _id: prevBatchId, enrolledCount: { $gt: 0 } },
        { $inc: { enrolledCount: -1 } },
      );
    }
    if (willBeConfirmed && (!wasConfirmed || batchChanged)) {
      const targetBatch = await this.batchModel.findOneAndUpdate(
        { _id: nextBatchId, $expr: { $lt: ['$enrolledCount', '$capacity'] } },
        { $inc: { enrolledCount: 1 } },
        { new: true },
      );
      if (!targetBatch) {
        if (wasConfirmed && batchChanged) {
          await this.batchModel.updateOne({ _id: prevBatchId }, { $inc: { enrolledCount: 1 } });
        }
        throw new ConflictException('Target training batch has reached maximum capacity');
      }
      if (targetBatch.enrolledCount >= targetBatch.capacity) {
        targetBatch.status = TrainingBatchStatus.FULL;
        await targetBatch.save();
      }
    }

    if (dto.status !== undefined && dto.status !== prevStatus) {
      existing.status = dto.status;
      existing.reviewedBy = new Types.ObjectId(userId);
      if (dto.status === TrainingRegistrationStatus.CONFIRMED && !existing.confirmedAt) {
        existing.confirmedAt = new Date();
      }
      existing.statusHistory.push({
        status: dto.status,
        changedBy: new Types.ObjectId(userId),
        notes: dto.reviewNotes?.trim() || 'Updated by administrator',
        changedAt: new Date(),
      });
    }

    await existing.save();

    return this.registrationModel
      .findById(existing._id)
      .populate('courseId', 'code title')
      .populate('batchId', 'batchCode startDate locationName')
      .populate('documentIds')
      .lean();
  }

  async deleteAdminRegistration(id: string, userId: string): Promise<void> {
    const existing = await this.registrationModel.findById(id);
    if (!existing) throw new NotFoundException('Training registration not found');

    if (existing.status === TrainingRegistrationStatus.CONFIRMED) {
      await this.batchModel.updateOne(
        { _id: existing.batchId, enrolledCount: { $gt: 0 } },
        { $inc: { enrolledCount: -1 } },
      );
    }

    await this.documentModel.deleteMany({ registrationId: existing._id });
    await this.registrationModel.deleteOne({ _id: existing._id });

    await this.auditLogsService.record({
      userId,
      action: 'TRAINING_REGISTRATION_DELETED',
      resource: 'training_registrations',
      resourceId: id,
      changes: { registrationNumber: existing.registrationNumber },
    });
  }

  async findAdminRegistrations(
    query: PaginationQueryDto & { status?: TrainingRegistrationStatus; batchId?: string },
  ) {
    const filter: Record<string, unknown> = {};
    if (query.status) filter['status'] = query.status;
    if (query.batchId) filter['batchId'] = new Types.ObjectId(query.batchId);
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [{ registrationNumber: regex }, { candidateName: regex }, { email: regex }];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.registrationModel
        .find(filter)
        .populate('courseId', 'code title')
        .populate('batchId', 'batchCode startDate locationName')
        .populate('documentIds')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.registrationModel.countDocuments(filter),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async reviewRegistration(id: string, dto: ReviewTrainingRegistrationDto, userId: string) {
    const registration = await this.registrationModel.findById(id);
    if (!registration) throw new NotFoundException('Training registration not found');

    const prevStatus = registration.status;
    registration.status = dto.status;
    registration.reviewedBy = new Types.ObjectId(userId);
    registration.reviewNotes = dto.reviewNotes;
    if (dto.status === TrainingRegistrationStatus.CONFIRMED && !registration.confirmedAt) {
      registration.confirmedAt = new Date();
    }
    registration.statusHistory.push({
      status: dto.status,
      changedBy: new Types.ObjectId(userId),
      notes: dto.reviewNotes,
      changedAt: new Date(),
    });

    // Update batch enrolledCount atomically when confirming or un-confirming
    if (
      prevStatus !== TrainingRegistrationStatus.CONFIRMED &&
      dto.status === TrainingRegistrationStatus.CONFIRMED
    ) {
      const batch = await this.batchModel.findOneAndUpdate(
        {
          _id: registration.batchId,
          $expr: { $lt: ['$enrolledCount', '$capacity'] },
        },
        { $inc: { enrolledCount: 1 } },
        { new: true },
      );
      if (!batch) {
        throw new ConflictException('Training batch has reached maximum capacity');
      }
      if (batch.enrolledCount >= batch.capacity) {
        batch.status = TrainingBatchStatus.FULL;
        await batch.save();
      }
    } else if (
      prevStatus === TrainingRegistrationStatus.CONFIRMED &&
      dto.status !== TrainingRegistrationStatus.CONFIRMED
    ) {
      await this.batchModel.updateOne(
        { _id: registration.batchId, enrolledCount: { $gt: 0 } },
        { $inc: { enrolledCount: -1 } },
      );
    }

    await registration.save();

    await this.auditLogsService.record({
      userId,
      action: 'TRAINING_REGISTRATION_REVIEWED',
      resource: 'training_registrations',
      resourceId: id,
      changes: { from: prevStatus, to: dto.status },
    });

    await this.emailService.sendEmail({
      to: registration.email,
      subject: `Training Registration Update — ${registration.registrationNumber}`,
      templateName: 'training-registration-status',
      html: `<p>Dear ${registration.candidateName},</p><p>Your registration <strong>${registration.registrationNumber}</strong> status has been updated to <strong>${dto.status}</strong>.</p>${dto.reviewNotes ? `<p>Notes: ${dto.reviewNotes}</p>` : ''}`,
      metadata: { registrationNumber: registration.registrationNumber, status: dto.status },
    });

    return registration.toObject();
  }

  private async generateRegistrationNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `MNDT-TRN-${year}-`;
    const latest = await this.registrationModel
      .findOne({ registrationNumber: { $regex: `^${prefix}` } })
      .sort({ registrationNumber: -1 })
      .select('registrationNumber')
      .lean();
    const lastSeq = latest
      ? Number.parseInt(latest.registrationNumber.replace(prefix, ''), 10) || 0
      : 0;
    return `${prefix}${String(lastSeq + 1).padStart(4, '0')}`;
  }
}
