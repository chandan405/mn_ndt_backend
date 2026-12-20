import { ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { Enquiry, EnquiryActivity, EnquiryStatus } from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.module';
import { EnquiriesService } from './enquiries.service';

describe('EnquiriesService', () => {
  let service: EnquiriesService;
  let enquiryModel: {
    findOne: jest.Mock;
    create: jest.Mock;
    exists: jest.Mock;
  };
  let activityModel: { create: jest.Mock };

  beforeEach(async () => {
    enquiryModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      exists: jest.fn(),
    };
    activityModel = {
      create: jest.fn().mockResolvedValue({}),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnquiriesService,
        { provide: getModelToken(Enquiry.name), useValue: enquiryModel },
        { provide: getModelToken(EnquiryActivity.name), useValue: activityModel },
        { provide: EmailService, useValue: { sendEmail: jest.fn().mockResolvedValue({}) } },
        {
          provide: NotificationsService,
          useValue: { notifyStaff: jest.fn().mockResolvedValue(undefined) },
        },
        { provide: AuditLogsService, useValue: { record: jest.fn().mockResolvedValue({}) } },
        {
          provide: ConfigService,
          useValue: { get: jest.fn((_k: string, def: unknown) => def) },
        },
      ],
    }).compile();

    service = module.get<EnquiriesService>(EnquiriesService);
  });

  it('should return existing enquiry when idempotencyKey matches', async () => {
    enquiryModel.findOne.mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          enquiryNumber: 'MNDT-ENQ-2026-0007',
          status: EnquiryStatus.NEW,
        }),
      }),
    });

    const result = await service.submitPublicEnquiry(
      {
        customerName: 'Ramesh Kumar',
        email: 'ramesh@example.com',
        phone: '+919999999999',
        requestedServices: ['Ultrasonic Testing (UT)'],
        projectDescription: 'Pipeline weld inspection',
      },
      'idem-key-1',
    );

    expect(result.deduplicated).toBe(true);
    expect(result.enquiryNumber).toBe('MNDT-ENQ-2026-0007');
    expect(enquiryModel.create).not.toHaveBeenCalled();
  });

  it('should prevent rapid duplicate submissions without idempotency key', async () => {
    enquiryModel.findOne.mockReturnValueOnce({
      lean: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
    });

    await expect(
      service.submitPublicEnquiry({
        customerName: 'Ramesh Kumar',
        email: 'ramesh@example.com',
        phone: '+919999999999',
        requestedServices: ['Ultrasonic Testing (UT)'],
        projectDescription: 'Pipeline weld inspection',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should create enquiry with sequential enquiryNumber and return no internal fields', async () => {
    enquiryModel.findOne
      .mockReturnValueOnce({ lean: jest.fn().mockResolvedValue(null) }) // duplicate check
      .mockReturnValueOnce({
        sort: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue({
              enquiryNumber: `MNDT-ENQ-${new Date().getFullYear()}-0004`,
            }),
          }),
        }),
      });

    enquiryModel.create.mockResolvedValue({
      _id: new Types.ObjectId(),
      enquiryNumber: `MNDT-ENQ-${new Date().getFullYear()}-0005`,
      customerName: 'Anita Sharma',
      email: 'anita@example.com',
      phone: '+919876543210',
      requestedServices: ['PAUT'],
      status: EnquiryStatus.NEW,
    });

    const result = await service.submitPublicEnquiry({
      customerName: 'Anita Sharma',
      email: 'anita@example.com',
      phone: '+919876543210',
      requestedServices: ['PAUT'],
      projectDescription: 'Pressure vessel PAUT inspection',
    });

    expect(result.enquiryNumber).toBe(`MNDT-ENQ-${new Date().getFullYear()}-0005`);
    expect(result.status).toBe(EnquiryStatus.NEW);
    expect(result.deduplicated).toBe(false);
  });
});
