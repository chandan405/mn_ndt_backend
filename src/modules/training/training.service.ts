import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Model, Types } from 'mongoose';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta } from '../../common/utils/response.util';
import { escapeRegex, toSlug } from '../../common/utils/slug.util';
import {
  Role,
  RoleDocument,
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
  User,
  UserDocument,
  UserStatus,
  UserType,
} from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.module';
import { generateTrainingCertificatePdf } from './certificate-pdf.util';
import {
  AdminCreateTraineeDto,
  AdminCreateTrainingRegistrationDto,
  AdminUpdateTraineeDto,
  AdminUpdateTrainingRegistrationDto,
  CompleteTrainingRegistrationDto,
  CreateTrainingBatchDto,
  CreateTrainingCourseDto,
  CreateTrainingRegistrationDto,
  ReviewTrainingRegistrationDto,
} from './dto/training.dto';

const ENROLLED_STATUSES = new Set<TrainingRegistrationStatus>([
  TrainingRegistrationStatus.CONFIRMED,
  TrainingRegistrationStatus.COMPLETED,
]);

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
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Role.name)
    private readonly roleModel: Model<RoleDocument>,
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

  async registerCandidate(dto: CreateTrainingRegistrationDto, authenticatedUserId?: string) {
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

    let linkedUserId: Types.ObjectId | undefined = authenticatedUserId
      ? new Types.ObjectId(authenticatedUserId)
      : undefined;
    if (!linkedUserId) {
      const traineeAccount = await this.userModel
        .findOne({ email, userType: UserType.TRAINEE, isDeleted: false })
        .select('_id')
        .lean();
      if (traineeAccount) {
        linkedUserId = traineeAccount._id;
      }
    }

    const registrationNumber = await this.generateRegistrationNumber();
    const created = await this.registrationModel.create({
      registrationNumber,
      courseId: course._id,
      batchId: batch._id,
      userId: linkedUserId,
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
    if (ENROLLED_STATUSES.has(targetStatus)) {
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

    const traineeAccount = await this.userModel
      .findOne({ email, userType: UserType.TRAINEE, isDeleted: false })
      .select('_id')
      .lean();
    const registrationNumber = await this.generateRegistrationNumber();
    const isCompleted = targetStatus === TrainingRegistrationStatus.COMPLETED;
    const certificateNumber = isCompleted ? await this.generateCertificateNumber() : undefined;

    const created = await this.registrationModel.create({
      registrationNumber,
      courseId: course._id,
      batchId: batch._id,
      userId: traineeAccount?._id,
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
      confirmedAt: ENROLLED_STATUSES.has(targetStatus) ? new Date() : undefined,
      completedAt: isCompleted ? new Date() : undefined,
      certificateNumber,
      certificateIssued: isCompleted,
      certificateIssuedAt: isCompleted ? new Date() : undefined,
      certificateIssuedBy: isCompleted ? new Types.ObjectId(userId) : undefined,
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

    const wasEnrolled = ENROLLED_STATUSES.has(prevStatus);
    const willBeEnrolled = ENROLLED_STATUSES.has(nextStatus);
    const batchChanged = prevBatchId !== nextBatchId;

    if (wasEnrolled && (!willBeEnrolled || batchChanged)) {
      await this.batchModel.updateOne(
        { _id: prevBatchId, enrolledCount: { $gt: 0 } },
        { $inc: { enrolledCount: -1 } },
      );
    }
    if (willBeEnrolled && (!wasEnrolled || batchChanged)) {
      const targetBatch = await this.batchModel.findOneAndUpdate(
        { _id: nextBatchId, $expr: { $lt: ['$enrolledCount', '$capacity'] } },
        { $inc: { enrolledCount: 1 } },
        { new: true },
      );
      if (!targetBatch) {
        if (wasEnrolled && batchChanged) {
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
      if (ENROLLED_STATUSES.has(dto.status) && !existing.confirmedAt) {
        existing.confirmedAt = new Date();
      }
      if (dto.status === TrainingRegistrationStatus.COMPLETED && !existing.certificateIssued) {
        existing.completedAt = existing.completedAt ?? new Date();
        existing.certificateNumber =
          existing.certificateNumber ?? (await this.generateCertificateNumber());
        existing.certificateIssued = true;
        existing.certificateIssuedAt = new Date();
        existing.certificateIssuedBy = new Types.ObjectId(userId);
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
    if (ENROLLED_STATUSES.has(dto.status) && !registration.confirmedAt) {
      registration.confirmedAt = new Date();
    }
    if (dto.status === TrainingRegistrationStatus.COMPLETED && !registration.certificateIssued) {
      registration.completedAt = registration.completedAt ?? new Date();
      registration.certificateNumber =
        registration.certificateNumber ?? (await this.generateCertificateNumber());
      registration.certificateIssued = true;
      registration.certificateIssuedAt = new Date();
      registration.certificateIssuedBy = new Types.ObjectId(userId);
    }
    registration.statusHistory.push({
      status: dto.status,
      changedBy: new Types.ObjectId(userId),
      notes: dto.reviewNotes,
      changedAt: new Date(),
    });

    // Update batch enrolledCount atomically when entering or leaving enrolled states
    const wasEnrolled = ENROLLED_STATUSES.has(prevStatus);
    const willBeEnrolled = ENROLLED_STATUSES.has(dto.status);
    if (!wasEnrolled && willBeEnrolled) {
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
    } else if (wasEnrolled && !willBeEnrolled) {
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

  async completeRegistration(id: string, dto: CompleteTrainingRegistrationDto, userId: string) {
    const registration = await this.registrationModel.findById(id);
    if (!registration) throw new NotFoundException('Training registration not found');

    if (
      registration.status === TrainingRegistrationStatus.REJECTED ||
      registration.status === TrainingRegistrationStatus.CANCELLED
    ) {
      throw new BadRequestException('Cannot complete a rejected or cancelled registration');
    }

    const prevStatus = registration.status;
    const wasEnrolled = ENROLLED_STATUSES.has(prevStatus);
    if (!wasEnrolled) {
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
    }

    let certificateNumber = dto.certificateNumber?.trim().toUpperCase();
    if (certificateNumber) {
      const dup = await this.registrationModel.findOne({
        certificateNumber,
        _id: { $ne: registration._id },
      });
      if (dup) {
        throw new ConflictException(`Certificate number ${certificateNumber} already exists`);
      }
    } else {
      certificateNumber =
        registration.certificateNumber ?? (await this.generateCertificateNumber());
    }

    const completedAt = dto.completedAt ? new Date(dto.completedAt) : new Date();
    registration.status = TrainingRegistrationStatus.COMPLETED;
    registration.reviewedBy = new Types.ObjectId(userId);
    registration.confirmedAt = registration.confirmedAt ?? completedAt;
    registration.completedAt = completedAt;
    registration.certificateNumber = certificateNumber;
    registration.certificateIssued = true;
    registration.certificateIssuedAt = new Date();
    registration.certificateIssuedBy = new Types.ObjectId(userId);
    if (dto.certificateRemarks !== undefined) {
      registration.certificateRemarks = dto.certificateRemarks.trim() || undefined;
    }
    if (dto.candidatePhotoUrl !== undefined) {
      registration.candidatePhotoUrl = dto.candidatePhotoUrl.trim() || undefined;
    }
    if (dto.trainingHours !== undefined) registration.trainingHours = dto.trainingHours;
    if (dto.validTill !== undefined) {
      registration.validTill = dto.validTill ? new Date(dto.validTill) : undefined;
    }
    if (dto.examinerName !== undefined) {
      registration.examinerName = dto.examinerName.trim() || undefined;
    }
    if (dto.examinerDetails !== undefined) {
      registration.examinerDetails = dto.examinerDetails.trim() || undefined;
    }
    if (dto.generalMarksObtained !== undefined) {
      registration.generalMarksObtained = dto.generalMarksObtained;
    }
    if (dto.generalTotalMarks !== undefined) {
      registration.generalTotalMarks = dto.generalTotalMarks;
    }
    if (dto.specificMarksObtained !== undefined) {
      registration.specificMarksObtained = dto.specificMarksObtained;
    }
    if (dto.specificTotalMarks !== undefined) {
      registration.specificTotalMarks = dto.specificTotalMarks;
    }
    if (dto.practicalMarksObtained !== undefined) {
      registration.practicalMarksObtained = dto.practicalMarksObtained;
    }
    if (dto.practicalTotalMarks !== undefined) {
      registration.practicalTotalMarks = dto.practicalTotalMarks;
    }
    if (dto.nearVision !== undefined) registration.nearVision = dto.nearVision.trim() || undefined;
    if (dto.colorVision !== undefined) {
      registration.colorVision = dto.colorVision.trim() || undefined;
    }
    if (dto.shadesOfGray !== undefined) {
      registration.shadesOfGray = dto.shadesOfGray.trim() || undefined;
    }
    if (dto.eyeExamDate !== undefined) {
      registration.eyeExamDate = dto.eyeExamDate ? new Date(dto.eyeExamDate) : undefined;
    }

    if (!registration.candidatePhotoUrl && registration.userId) {
      const linkedUser = await this.userModel
        .findOne({ _id: registration.userId, isDeleted: false })
        .select('profilePhotoUrl')
        .lean();
      if (linkedUser?.profilePhotoUrl) {
        registration.candidatePhotoUrl = linkedUser.profilePhotoUrl;
      }
    }

    if (registration.candidatePhotoUrl && registration.userId) {
      await this.userModel.updateOne(
        {
          _id: registration.userId,
          $or: [{ profilePhotoUrl: { $exists: false } }, { profilePhotoUrl: '' }],
        },
        { $set: { profilePhotoUrl: registration.candidatePhotoUrl } },
      );
    }

    registration.statusHistory.push({
      status: TrainingRegistrationStatus.COMPLETED,
      changedBy: new Types.ObjectId(userId),
      notes: `Training completed & certificate ${certificateNumber} issued`,
      changedAt: new Date(),
    });

    await registration.save();

    await this.auditLogsService.record({
      userId,
      action: 'TRAINING_CERTIFICATE_ISSUED',
      resource: 'training_registrations',
      resourceId: id,
      changes: { from: prevStatus, to: TrainingRegistrationStatus.COMPLETED, certificateNumber },
    });

    await this.emailService.sendEmail({
      to: registration.email,
      subject: `Malla NDT Training Certificate Ready — ${certificateNumber}`,
      templateName: 'training-certificate-issued',
      html: `<p>Dear ${registration.candidateName},</p><p>Congratulations on completing your training program (Registration <strong>${registration.registrationNumber}</strong>). Your certificate <strong>${certificateNumber}</strong> is now available to download from your Malla NDT Trainee Profile.</p>`,
      metadata: {
        registrationNumber: registration.registrationNumber,
        certificateNumber,
      },
    });

    return this.registrationModel
      .findById(registration._id)
      .populate('courseId', 'code title methodCode level durationDays')
      .populate('batchId', 'batchCode startDate endDate locationName')
      .populate('documentIds')
      .lean();
  }

  async findMyRegistrations(user: AuthenticatedUser) {
    if (String(user.userType) !== String(UserType.TRAINEE)) {
      throw new ForbiddenException(
        'Trainee profile registrations are restricted to trainee accounts',
      );
    }

    const email = user.email.trim().toLowerCase();
    const userObjectId = new Types.ObjectId(user.userId);
    await this.registrationModel.updateMany(
      { email, userId: { $exists: false } },
      { $set: { userId: userObjectId } },
    );

    return this.registrationModel
      .find({ $or: [{ userId: userObjectId }, { email }] })
      .populate('courseId', 'code slug title methodCode level durationDays authorizationBasis')
      .populate('batchId', 'batchCode startDate endDate locationName mode status')
      .populate('documentIds')
      .sort({ createdAt: -1 })
      .lean();
  }

  async findAdminTrainees(query: PaginationQueryDto): Promise<{
    items: Array<Record<string, unknown>>;
    meta: ReturnType<typeof buildPaginationMeta>;
  }> {
    const filter: Record<string, unknown> = {
      userType: UserType.TRAINEE,
      isDeleted: false,
    };
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [
        { firstName: regex },
        { lastName: regex },
        { email: regex },
        { phone: regex },
        { companyOrOrganization: regex },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [trainees, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select(
          'firstName lastName email phone highestQualification companyOrOrganization ndtExperienceYears dateOfBirth address city state profilePhotoUrl status lastLoginAt createdAt',
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);

    if (trainees.length === 0) {
      return { items: [], meta: buildPaginationMeta(query.page, query.limit, total) };
    }

    const traineeIds = trainees.map((t) => t._id);
    const traineeEmails = trainees.map((t) => t.email.toLowerCase());
    const registrations = await this.registrationModel
      .find({ $or: [{ userId: { $in: traineeIds } }, { email: { $in: traineeEmails } }] })
      .populate('courseId', 'code title methodCode level durationDays')
      .populate('batchId', 'batchCode startDate endDate locationName')
      .sort({ createdAt: -1 })
      .lean();

    const items: Array<Record<string, unknown>> = trainees.map((trainee) => {
      const traineeIdStr = trainee._id.toString();
      const traineeEmail = trainee.email.toLowerCase();
      const traineeRegs = registrations.filter(
        (r) => r.userId?.toString() === traineeIdStr || r.email.toLowerCase() === traineeEmail,
      );
      const completedRegs = traineeRegs.filter(
        (r) => r.status === TrainingRegistrationStatus.COMPLETED && r.certificateIssued,
      );

      return {
        ...trainee,
        totalRegistrations: traineeRegs.length,
        completedCount: completedRegs.length,
        registrations: traineeRegs,
      };
    });

    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findAdminTraineeById(id: string): Promise<Record<string, unknown>> {
    const trainee = await this.userModel
      .findOne({ _id: id, userType: UserType.TRAINEE, isDeleted: false })
      .select(
        'firstName lastName email phone highestQualification companyOrOrganization ndtExperienceYears dateOfBirth address city state profilePhotoUrl status lastLoginAt createdAt',
      )
      .lean();
    if (!trainee) {
      throw new NotFoundException('Trainee profile not found');
    }

    const registrations = await this.registrationModel
      .find({ $or: [{ userId: trainee._id }, { email: trainee.email.toLowerCase() }] })
      .populate('courseId', 'code title methodCode level durationDays authorizationBasis')
      .populate('batchId', 'batchCode startDate endDate locationName mode')
      .populate('documentIds')
      .sort({ createdAt: -1 })
      .lean();

    return { ...trainee, registrations };
  }

  async createAdminTrainee(
    dto: AdminCreateTraineeDto,
    actor: AuthenticatedUser,
  ): Promise<Record<string, unknown>> {
    const isAdminOrSuperAdmin =
      actor.roles.includes('SUPER_ADMIN') || actor.roles.includes('ADMIN');
    if (!isAdminOrSuperAdmin) {
      throw new ForbiddenException('Only Admin or Super Admin can create trainee accounts');
    }

    if (!dto.profilePhotoUrl?.trim()) {
      throw new BadRequestException('Trainee passport photo is required');
    }

    const email = dto.email.trim().toLowerCase();
    const existing = await this.userModel.findOne({ email, isDeleted: false }).lean();
    if (existing) {
      throw new ConflictException({
        message: 'An account with this email already exists',
        errorCode: 'USER_EMAIL_EXISTS',
      });
    }

    const traineeRole = await this.roleModel.findOne({ code: 'TRAINEE', isActive: true }).lean();
    const passwordHash = await bcrypt.hash(dto.password, 12);

    const created = await this.userModel.create({
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email,
      phone: dto.phone.trim(),
      passwordHash,
      userType: UserType.TRAINEE,
      status: UserStatus.ACTIVE,
      roleIds: traineeRole ? [traineeRole._id] : [],
      directPermissions: [],
      highestQualification: dto.highestQualification?.trim(),
      companyOrOrganization: dto.companyOrOrganization?.trim(),
      ndtExperienceYears: dto.ndtExperienceYears ?? 0,
      dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
      address: dto.address?.trim(),
      city: dto.city?.trim(),
      state: dto.state?.trim(),
      profilePhotoUrl: dto.profilePhotoUrl.trim(),
    });

    await this.registrationModel.updateMany(
      { email, userId: { $exists: false } },
      { $set: { userId: created._id } },
    );

    await this.registrationModel.updateMany(
      {
        $or: [{ userId: created._id }, { email }],
        $and: [{ $or: [{ candidatePhotoUrl: { $exists: false } }, { candidatePhotoUrl: '' }] }],
      },
      { $set: { candidatePhotoUrl: created.profilePhotoUrl } },
    );

    await this.auditLogsService.record({
      userId: actor.userId,
      userEmail: actor.email,
      action: 'TRAINEE_CREATED_BY_ADMIN',
      resource: 'users',
      resourceId: created._id.toString(),
      changes: { email, firstName: created.firstName, lastName: created.lastName },
    });

    return {
      _id: created._id,
      firstName: created.firstName,
      lastName: created.lastName,
      email: created.email,
      phone: created.phone,
      userType: created.userType,
      status: created.status,
      highestQualification: created.highestQualification,
      companyOrOrganization: created.companyOrOrganization,
      ndtExperienceYears: created.ndtExperienceYears,
      dateOfBirth: created.dateOfBirth,
      address: created.address,
      city: created.city,
      state: created.state,
      profilePhotoUrl: created.profilePhotoUrl,
      createdAt: created.get('createdAt') as Date,
    };
  }

  async updateAdminTrainee(
    id: string,
    dto: AdminUpdateTraineeDto,
    actor: AuthenticatedUser,
  ): Promise<Record<string, unknown>> {
    const isAdminOrSuperAdmin =
      actor.roles.includes('SUPER_ADMIN') || actor.roles.includes('ADMIN');
    if (!isAdminOrSuperAdmin) {
      throw new ForbiddenException('Only Admin or Super Admin can update trainee accounts');
    }

    const trainee = await this.userModel.findOne({
      _id: id,
      userType: UserType.TRAINEE,
      isDeleted: false,
    });
    if (!trainee) {
      throw new NotFoundException('Trainee profile not found');
    }

    if (dto.firstName !== undefined) trainee.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) trainee.lastName = dto.lastName.trim();
    if (dto.phone !== undefined) trainee.phone = dto.phone.trim();
    if (dto.highestQualification !== undefined) {
      trainee.highestQualification = dto.highestQualification.trim() || undefined;
    }
    if (dto.companyOrOrganization !== undefined) {
      trainee.companyOrOrganization = dto.companyOrOrganization.trim() || undefined;
    }
    if (dto.ndtExperienceYears !== undefined) trainee.ndtExperienceYears = dto.ndtExperienceYears;
    if (dto.city !== undefined) trainee.city = dto.city.trim() || undefined;
    if (dto.state !== undefined) trainee.state = dto.state.trim() || undefined;
    if (dto.profilePhotoUrl !== undefined) {
      trainee.profilePhotoUrl = dto.profilePhotoUrl.trim() || undefined;
    }

    await trainee.save();

    await this.auditLogsService.record({
      userId: actor.userId,
      userEmail: actor.email,
      action: 'TRAINEE_UPDATED_BY_ADMIN',
      resource: 'users',
      resourceId: trainee._id.toString(),
      changes: { profilePhotoUrl: trainee.profilePhotoUrl },
    });

    return this.findAdminTraineeById(id);
  }

  async generateCertificateForTrainee(
    registrationId: string,
    user: AuthenticatedUser,
  ): Promise<{ buffer: Buffer; fileName: string }> {
    const reg = await this.registrationModel
      .findById(registrationId)
      .populate('courseId')
      .populate('batchId')
      .lean();
    if (!reg) {
      throw new NotFoundException('Training registration not found');
    }

    const isOwner =
      reg.userId?.toString() === user.userId ||
      reg.email.toLowerCase() === user.email.toLowerCase();
    if (!isOwner) {
      throw new ForbiddenException('You can only download certificates belonging to your profile');
    }

    return this.renderRegistrationCertificate(reg);
  }

  async generateCertificateForAdmin(
    registrationId: string,
    user: AuthenticatedUser,
  ): Promise<{ buffer: Buffer; fileName: string }> {
    const isAdminOrSuperAdmin = user.roles.includes('SUPER_ADMIN') || user.roles.includes('ADMIN');
    if (!isAdminOrSuperAdmin) {
      throw new ForbiddenException(
        'Certificate download access is restricted to Admin, Super Admin, and the certified trainee',
      );
    }

    const reg = await this.registrationModel
      .findById(registrationId)
      .populate('courseId')
      .populate('batchId')
      .lean();
    if (!reg) {
      throw new NotFoundException('Training registration not found');
    }

    const pdf = await this.renderRegistrationCertificate(reg);

    await this.auditLogsService.record({
      userId: user.userId,
      userEmail: user.email,
      action: 'TRAINING_CERTIFICATE_DOWNLOADED',
      resource: 'training_registrations',
      resourceId: registrationId,
      changes: { certificateNumber: reg.certificateNumber },
    });

    return pdf;
  }

  private async renderRegistrationCertificate(reg: {
    status: TrainingRegistrationStatus;
    certificateIssued?: boolean;
    certificateNumber?: string;
    registrationNumber: string;
    candidateName: string;
    email?: string;
    userId?: Types.ObjectId;
    companyOrOrganization?: string;
    completedAt?: Date;
    certificateIssuedAt?: Date;
    certificateRemarks?: string;
    candidatePhotoUrl?: string;
    trainingHours?: number;
    validTill?: Date;
    examinerName?: string;
    examinerDetails?: string;
    generalMarksObtained?: number;
    generalTotalMarks?: number;
    specificMarksObtained?: number;
    specificTotalMarks?: number;
    practicalMarksObtained?: number;
    practicalTotalMarks?: number;
    nearVision?: string;
    colorVision?: string;
    shadesOfGray?: string;
    eyeExamDate?: Date;
    courseId?:
      | Types.ObjectId
      | {
          code?: string;
          title?: string;
          methodCode?: string;
          level?: string;
          authorizationBasis?: string;
          durationDays?: number;
          theoryHours?: number;
          practicalHours?: number;
        };
    batchId?:
      | Types.ObjectId
      | {
          batchCode?: string;
          locationName?: string;
          startDate?: Date;
          endDate?: Date;
        };
  }): Promise<{ buffer: Buffer; fileName: string }> {
    const { status, certificateIssued, certificateNumber } = reg;

    if (
      status !== TrainingRegistrationStatus.COMPLETED ||
      !certificateIssued ||
      !certificateNumber
    ) {
      throw new BadRequestException({
        message: 'Certificate is available only after training is marked COMPLETED',
        errorCode: 'TRAINING_NOT_COMPLETED',
      });
    }

    let candidatePhotoUrl = reg.candidatePhotoUrl;
    if (!candidatePhotoUrl && (reg.userId || reg.email)) {
      const linkedUser = await this.userModel
        .findOne(
          reg.userId
            ? { _id: reg.userId, isDeleted: false }
            : { email: reg.email?.toLowerCase(), isDeleted: false },
        )
        .select('profilePhotoUrl')
        .lean();
      candidatePhotoUrl = linkedUser?.profilePhotoUrl;
    }

    const course =
      reg.courseId && typeof reg.courseId === 'object' && 'title' in reg.courseId
        ? reg.courseId
        : {};
    const batch =
      reg.batchId && typeof reg.batchId === 'object' && 'batchCode' in reg.batchId
        ? reg.batchId
        : {};

    const buffer = await generateTrainingCertificatePdf({
      certificateNumber,
      registrationNumber: reg.registrationNumber,
      candidateName: reg.candidateName,
      companyOrOrganization: reg.companyOrOrganization,
      candidatePhotoUrl,
      courseCode: course.code ?? 'NDT',
      courseTitle: course.title ?? 'NDT Training Program',
      methodCode: course.methodCode ?? 'NDT',
      level: course.level ?? 'Level II',
      authorizationBasis:
        course.authorizationBasis ?? 'Malla NDT Structured Training & Assessment Program',
      durationDays: course.durationDays ?? 10,
      theoryHours: course.theoryHours,
      practicalHours: course.practicalHours,
      trainingHours: reg.trainingHours,
      batchCode: batch.batchCode ?? 'BATCH',
      locationName: batch.locationName ?? 'Malla NDT Training Center',
      startDate: batch.startDate ? new Date(batch.startDate) : undefined,
      endDate: batch.endDate ? new Date(batch.endDate) : undefined,
      completedAt: reg.completedAt ? new Date(reg.completedAt) : new Date(),
      issuedAt: reg.certificateIssuedAt ? new Date(reg.certificateIssuedAt) : new Date(),
      validTill: reg.validTill ? new Date(reg.validTill) : undefined,
      examinerName: reg.examinerName,
      examinerDetails: reg.examinerDetails,
      certificateRemarks: reg.certificateRemarks,
      generalMarksObtained: reg.generalMarksObtained,
      generalTotalMarks: reg.generalTotalMarks,
      specificMarksObtained: reg.specificMarksObtained,
      specificTotalMarks: reg.specificTotalMarks,
      practicalMarksObtained: reg.practicalMarksObtained,
      practicalTotalMarks: reg.practicalTotalMarks,
      nearVision: reg.nearVision,
      colorVision: reg.colorVision,
      shadesOfGray: reg.shadesOfGray,
      eyeExamDate: reg.eyeExamDate ? new Date(reg.eyeExamDate) : undefined,
    });

    const safeCert = certificateNumber.replace(/[^A-Za-z0-9-_]/g, '');
    return {
      buffer,
      fileName: `Malla-NDT-Certificate-${safeCert}.pdf`,
    };
  }

  private async generateCertificateNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `MNDT-CERT-${year}-`;
    const latest = await this.registrationModel
      .findOne({ certificateNumber: { $regex: `^${prefix}` } })
      .sort({ certificateNumber: -1 })
      .select('certificateNumber')
      .lean();
    const lastSeq = latest?.certificateNumber
      ? Number.parseInt(latest.certificateNumber.replace(prefix, ''), 10) || 0
      : 0;
    return `${prefix}${String(lastSeq + 1).padStart(4, '0')}`;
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
