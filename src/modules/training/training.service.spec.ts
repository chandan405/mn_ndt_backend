import { BadRequestException, ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import {
  TrainingBatch,
  TrainingBatchStatus,
  TrainingCourse,
  TrainingDocument,
  TrainingRegistration,
  TrainingRegistrationStatus,
} from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.module';
import { TrainingService } from './training.service';

describe('TrainingService', () => {
  let service: TrainingService;
  let courseModel: { findOne: jest.Mock };
  let batchModel: { findOne: jest.Mock; findOneAndUpdate: jest.Mock };
  let registrationModel: { findOne: jest.Mock; create: jest.Mock; findById: jest.Mock };

  beforeEach(async () => {
    courseModel = { findOne: jest.fn() };
    batchModel = { findOne: jest.fn(), findOneAndUpdate: jest.fn() };
    registrationModel = { findOne: jest.fn(), create: jest.fn(), findById: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrainingService,
        { provide: getModelToken(TrainingCourse.name), useValue: courseModel },
        { provide: getModelToken(TrainingBatch.name), useValue: batchModel },
        { provide: getModelToken(TrainingRegistration.name), useValue: registrationModel },
        { provide: getModelToken(TrainingDocument.name), useValue: { insertMany: jest.fn() } },
        { provide: EmailService, useValue: { sendEmail: jest.fn().mockResolvedValue({}) } },
        {
          provide: NotificationsService,
          useValue: { notifyStaff: jest.fn().mockResolvedValue(undefined) },
        },
        { provide: AuditLogsService, useValue: { record: jest.fn().mockResolvedValue({}) } },
      ],
    }).compile();

    service = module.get<TrainingService>(TrainingService);
  });

  it('should require disclaimerAccepted before submitting registration', async () => {
    await expect(
      service.registerCandidate({
        courseId: new Types.ObjectId().toString(),
        batchId: new Types.ObjectId().toString(),
        candidateName: 'Test Candidate',
        email: 'candidate@example.com',
        phone: '+919000000000',
        highestQualification: 'B.Tech',
        disclaimerAccepted: false,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject registration when batch is full', async () => {
    const courseId = new Types.ObjectId();
    const batchId = new Types.ObjectId();

    courseModel.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({ _id: courseId, title: 'UT Level II' }),
    });
    batchModel.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: batchId,
        courseId,
        status: TrainingBatchStatus.OPEN,
        capacity: 15,
        enrolledCount: 15,
      }),
    });

    await expect(
      service.registerCandidate({
        courseId: courseId.toString(),
        batchId: batchId.toString(),
        candidateName: 'Test Candidate',
        email: 'candidate@example.com',
        phone: '+919000000000',
        highestQualification: 'B.Tech',
        disclaimerAccepted: true,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should increment batch enrolledCount when confirming registration', async () => {
    const regId = new Types.ObjectId();
    const batchId = new Types.ObjectId();
    const regSave = jest.fn().mockResolvedValue(undefined);

    registrationModel.findById.mockResolvedValue({
      _id: regId,
      registrationNumber: 'MNDT-TRN-2026-0001',
      batchId,
      candidateName: 'Test Candidate',
      email: 'candidate@example.com',
      status: TrainingRegistrationStatus.SUBMITTED,
      statusHistory: [],
      save: regSave,
      toObject: jest.fn().mockReturnValue({
        registrationNumber: 'MNDT-TRN-2026-0001',
        status: TrainingRegistrationStatus.CONFIRMED,
      }),
    });

    batchModel.findOneAndUpdate.mockResolvedValue({
      _id: batchId,
      capacity: 15,
      enrolledCount: 1,
      status: TrainingBatchStatus.OPEN,
      save: jest.fn(),
    });

    const result = await service.reviewRegistration(
      regId.toString(),
      { status: TrainingRegistrationStatus.CONFIRMED, reviewNotes: 'Verified documents' },
      new Types.ObjectId().toString(),
    );

    expect(result.status).toBe(TrainingRegistrationStatus.CONFIRMED);
    expect(batchModel.findOneAndUpdate).toHaveBeenCalled();
    expect(regSave).toHaveBeenCalled();
  });
});
