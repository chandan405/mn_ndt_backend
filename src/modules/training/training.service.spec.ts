import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import {
  Role,
  TrainingBatch,
  TrainingBatchStatus,
  TrainingCourse,
  TrainingDocument,
  TrainingRegistration,
  TrainingRegistrationStatus,
  User,
  UserStatus,
  UserType,
} from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.module';
import { generateTrainingCertificatePdf } from './certificate-pdf.util';
import { TrainingService } from './training.service';

jest.mock('./certificate-pdf.util', () => ({
  generateTrainingCertificatePdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.4 mocked')),
}));

describe('TrainingService', () => {
  let service: TrainingService;
  let courseModel: { findOne: jest.Mock };
  let batchModel: { findOne: jest.Mock; findOneAndUpdate: jest.Mock };
  let registrationModel: {
    findOne: jest.Mock;
    create: jest.Mock;
    findById: jest.Mock;
    updateMany: jest.Mock;
  };
  let userModel: { findOne: jest.Mock; create: jest.Mock };
  let roleModel: { findOne: jest.Mock };

  beforeEach(async () => {
    courseModel = { findOne: jest.fn() };
    batchModel = { findOne: jest.fn(), findOneAndUpdate: jest.fn() };
    registrationModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ modifiedCount: 0 }),
    };
    userModel = {
      findOne: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(null) }),
      }),
      create: jest.fn(),
    };
    roleModel = { findOne: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrainingService,
        { provide: getModelToken(TrainingCourse.name), useValue: courseModel },
        { provide: getModelToken(TrainingBatch.name), useValue: batchModel },
        { provide: getModelToken(TrainingRegistration.name), useValue: registrationModel },
        { provide: getModelToken(TrainingDocument.name), useValue: { insertMany: jest.fn() } },
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Role.name), useValue: roleModel },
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

  it('allows owner trainee to download PDF certificate only when COMPLETED', async () => {
    const traineeId = new Types.ObjectId().toString();
    const otherTraineeId = new Types.ObjectId().toString();
    const regDoc = {
      _id: new Types.ObjectId(),
      registrationNumber: 'MNDT-TRN-2026-0005',
      userId: new Types.ObjectId(traineeId),
      email: 'trainee@example.com',
      candidateName: 'Aarav Sharma',
      status: TrainingRegistrationStatus.COMPLETED,
      certificateIssued: true,
      certificateNumber: 'MNDT-CERT-2026-0001',
      completedAt: new Date(),
      certificateIssuedAt: new Date(),
      courseId: {
        code: 'UT-L2',
        title: 'Ultrasonic Testing (UT) Level II',
        methodCode: 'UT',
        level: 'Level II',
        authorizationBasis: 'Malla NDT Structured Training Program',
        durationDays: 10,
      },
      batchId: {
        batchCode: 'UT-L2-2026-B1',
        locationName: 'Pipili Training Center',
        startDate: new Date(),
        endDate: new Date(),
      },
    };

    registrationModel.findById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(regDoc),
        }),
      }),
    });

    await expect(
      service.generateCertificateForTrainee(regDoc._id.toString(), {
        userId: otherTraineeId,
        email: 'other@example.com',
        firstName: 'Other',
        lastName: 'User',
        roles: ['TRAINEE'],
        permissions: [],
        userType: UserType.TRAINEE,
      }),
    ).rejects.toThrow(ForbiddenException);

    const pdf = await service.generateCertificateForTrainee(regDoc._id.toString(), {
      userId: traineeId,
      email: 'trainee@example.com',
      firstName: 'Aarav',
      lastName: 'Sharma',
      roles: ['TRAINEE'],
      permissions: [],
      userType: UserType.TRAINEE,
    });

    expect(pdf.fileName).toBe('Malla-NDT-Certificate-MNDT-CERT-2026-0001.pdf');
    expect(pdf.buffer.subarray(0, 4).toString('utf8')).toBe('%PDF');
  });

  it('restricts admin certificate download strictly to ADMIN and SUPER_ADMIN roles', async () => {
    const regId = new Types.ObjectId();
    const regDoc = {
      _id: regId,
      registrationNumber: 'MNDT-TRN-2026-0009',
      email: 'trainee@example.com',
      candidateName: 'Aarav Sharma',
      status: TrainingRegistrationStatus.COMPLETED,
      certificateIssued: true,
      certificateNumber: 'MNDT-CERT-2026-0002',
      completedAt: new Date(),
      certificateIssuedAt: new Date(),
      courseId: {
        code: 'MT-L2',
        title: 'MT Level II',
        methodCode: 'MT',
        level: 'Level II',
        durationDays: 5,
      },
      batchId: { batchCode: 'MT-B1', locationName: 'Pipili' },
    };

    registrationModel.findById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(regDoc),
        }),
      }),
    });

    await expect(
      service.generateCertificateForAdmin(regId.toString(), {
        userId: new Types.ObjectId().toString(),
        email: 'trainer@mallandt.local',
        firstName: 'Trainer',
        lastName: 'User',
        roles: ['TRAINING_MANAGER'],
        permissions: ['training.read', 'training.review'],
        userType: UserType.STAFF,
      }),
    ).rejects.toThrow(ForbiddenException);

    const adminPdf = await service.generateCertificateForAdmin(regId.toString(), {
      userId: new Types.ObjectId().toString(),
      email: 'admin@mallandt.local',
      firstName: 'Admin',
      lastName: 'User',
      roles: ['ADMIN'],
      permissions: ['training.read'],
      userType: UserType.STAFF,
    });
    expect(adminPdf.buffer.subarray(0, 4).toString('utf8')).toBe('%PDF');
  });

  it('allows only ADMIN or SUPER_ADMIN to create trainee accounts', async () => {
    await expect(
      service.createAdminTrainee(
        {
          firstName: 'Test',
          lastName: 'Trainee',
          email: 'test.trainee@example.com',
          phone: '+91 9777854338',
          password: 'Trainee@2026!Pass',
          profilePhotoUrl: 'https://cdn.example.com/trainee-photo.jpg',
        },
        {
          userId: new Types.ObjectId().toString(),
          email: 'trainer@mallandt.local',
          firstName: 'Trainer',
          lastName: 'User',
          roles: ['TRAINING_MANAGER'],
          permissions: ['training.manage'],
          userType: UserType.STAFF,
        },
      ),
    ).rejects.toThrow(ForbiddenException);

    userModel.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
    roleModel.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({ _id: new Types.ObjectId(), code: 'TRAINEE' }),
    });
    const createdId = new Types.ObjectId();
    userModel.create.mockResolvedValue({
      _id: createdId,
      firstName: 'Test',
      lastName: 'Trainee',
      email: 'test.trainee@example.com',
      phone: '+91 9777854338',
      userType: UserType.TRAINEE,
      status: UserStatus.ACTIVE,
      get: jest.fn().mockReturnValue(new Date()),
    });

    const created = await service.createAdminTrainee(
      {
        firstName: 'Test',
        lastName: 'Trainee',
        email: 'test.trainee@example.com',
        phone: '+91 9777854338',
        password: 'Trainee@2026!Pass',
        profilePhotoUrl: 'https://cdn.example.com/trainee-photo.jpg',
      },
      {
        userId: new Types.ObjectId().toString(),
        email: 'superadmin@mallandt.local',
        firstName: 'System',
        lastName: 'Admin',
        roles: ['SUPER_ADMIN'],
        permissions: ['training.manage'],
        userType: UserType.STAFF,
      },
    );

    expect(created['email']).toBe('test.trainee@example.com');
    expect(created['passwordHash']).toBeUndefined();
    expect(registrationModel.updateMany).toHaveBeenCalled();
  });

  it('passes trainee photo and exam/eye assessment data into certificate PDF generator', async () => {
    const regId = new Types.ObjectId();
    registrationModel.findById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({
            _id: regId,
            registrationNumber: 'MNDT-TRN-2026-0099',
            candidateName: 'Suryakanta Malla',
            candidatePhotoUrl: 'https://cdn.example.com/photo.jpg',
            status: TrainingRegistrationStatus.COMPLETED,
            certificateIssued: true,
            certificateNumber: 'MNDT-CERT-2026-0099',
            trainingHours: 40,
            generalMarksObtained: 36,
            generalTotalMarks: 40,
            specificMarksObtained: 18,
            specificTotalMarks: 20,
            practicalMarksObtained: 91,
            practicalTotalMarks: 100,
            nearVision: 'J1 at 12 inch',
            colorVision: 'Normal',
            shadesOfGray: 'Normal',
            courseId: {
              code: 'MT-L2',
              title: 'Magnetic Particle Testing',
              level: 'Level II',
              durationDays: 5,
            },
            batchId: { batchCode: 'MT-B1', locationName: 'Kujang, Odisha' },
          }),
        }),
      }),
    });

    await service.generateCertificateForAdmin(regId.toString(), {
      userId: new Types.ObjectId().toString(),
      email: 'superadmin@mallandt.local',
      firstName: 'System',
      lastName: 'Admin',
      roles: ['SUPER_ADMIN'],
      permissions: ['training.read'],
      userType: UserType.STAFF,
    });

    expect(generateTrainingCertificatePdf).toHaveBeenCalledWith(
      expect.objectContaining({
        candidatePhotoUrl: 'https://cdn.example.com/photo.jpg',
        trainingHours: 40,
        generalMarksObtained: 36,
        generalTotalMarks: 40,
        nearVision: 'J1 at 12 inch',
      }),
    );
  });
});
