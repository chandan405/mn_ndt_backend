import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Model } from 'mongoose';
import { toSlug } from '../../common/utils/slug.util';
import {
  Client,
  ClientDocument,
  ClientVerificationStatus,
  CompanyProfile,
  CompanyProfileDocument,
  GalleryCategory,
  GalleryItem,
  GalleryItemDocument,
  Industry,
  IndustryDocument,
  Location,
  LocationDocument,
  LocationType,
  NdtCategory,
  NdtService,
  NdtServiceDocument,
  Page,
  PageDocument,
  PageStatus,
  Permission,
  PermissionDocument,
  ProjectCategory,
  ProjectCategoryDocument,
  Role,
  RoleDocument,
  SeoMetadata,
  SeoMetadataDocument,
  Service,
  ServiceDocument,
  TeamMember,
  TeamMemberDocument,
  TrainingBatch,
  TrainingBatchDocument,
  TrainingBatchStatus,
  TrainingCourse,
  TrainingCourseDocument,
  TrainingMode,
  TrainingRegistration,
  TrainingRegistrationDocument,
  TrainingRegistrationStatus,
  User,
  UserDocument,
  UserStatus,
  UserType,
} from '../schemas';
import {
  SEED_CLIENTS,
  SEED_GALLERY_ITEMS,
  SEED_INDUSTRIES,
  SEED_NDT_SERVICES,
  SEED_SERVICES,
  SEED_TEAM,
  SEED_TRAINING_COURSES,
  SYSTEM_PERMISSIONS,
  SYSTEM_ROLES,
} from './seed-constants';

@Injectable()
export class SeederService {
  private readonly logger = new Logger(SeederService.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(Permission.name) private readonly permissionModel: Model<PermissionDocument>,
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(CompanyProfile.name) private readonly companyModel: Model<CompanyProfileDocument>,
    @InjectModel(Location.name) private readonly locationModel: Model<LocationDocument>,
    @InjectModel(NdtService.name) private readonly ndtServiceModel: Model<NdtServiceDocument>,
    @InjectModel(Service.name) private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(Industry.name) private readonly industryModel: Model<IndustryDocument>,
    @InjectModel(TeamMember.name) private readonly teamModel: Model<TeamMemberDocument>,
    @InjectModel(TrainingCourse.name) private readonly courseModel: Model<TrainingCourseDocument>,
    @InjectModel(TrainingBatch.name) private readonly batchModel: Model<TrainingBatchDocument>,
    @InjectModel(TrainingRegistration.name)
    private readonly registrationModel: Model<TrainingRegistrationDocument>,
    @InjectModel(Client.name) private readonly clientModel: Model<ClientDocument>,
    @InjectModel(GalleryItem.name) private readonly galleryModel: Model<GalleryItemDocument>,
    @InjectModel(ProjectCategory.name)
    private readonly projectCategoryModel: Model<ProjectCategoryDocument>,
    @InjectModel(Page.name) private readonly pageModel: Model<PageDocument>,
    @InjectModel(SeoMetadata.name) private readonly seoModel: Model<SeoMetadataDocument>,
  ) {}

  async runSeed(options: { seedAdminUser?: boolean } = {}): Promise<void> {
    this.logger.log('Starting Malla NDT database seed...');
    await this.seedPermissionsAndRoles();
    if (options.seedAdminUser) {
      await this.seedDefaultAdmin();
    }
    await this.seedCompanyProfileAndLocations();
    await this.seedNdtServices();
    await this.seedConsultancyAndTpiServices();
    await this.seedIndustries();
    await this.seedTeamMembers();
    await this.seedTrainingCoursesAndBatches();
    if (options.seedAdminUser) {
      await this.seedDemoTraineesAndRegistrations();
    }
    await this.seedClients();
    await this.seedGallery();
    await this.seedProjectCategories();
    await this.seedPagesAndSeo();
    this.logger.log('Malla NDT database seed completed.');
  }

  private async seedPermissionsAndRoles(): Promise<void> {
    for (const perm of SYSTEM_PERMISSIONS) {
      await this.permissionModel.updateOne({ code: perm.code }, { $set: perm }, { upsert: true });
    }

    for (const role of SYSTEM_ROLES) {
      await this.roleModel.updateOne({ name: role.name }, { $set: role }, { upsert: true });
    }
  }

  private async seedDefaultAdmin(): Promise<void> {
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    const configuredEmail = this.configService.get<string>('SEED_ADMIN_EMAIL')?.trim();
    const configuredPassword = this.configService.get<string>('SEED_ADMIN_PASSWORD')?.trim();

    if (nodeEnv === 'production' && (!configuredEmail || !configuredPassword)) {
      this.logger.warn(
        'Skipping default SUPER_ADMIN seeding in production: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD explicitly.',
      );
      return;
    }

    const adminEmail = configuredEmail || 'admin@mallandt.local';
    const adminPassword = configuredPassword || 'MallaNdt@Admin2026!';

    const existing = await this.userModel.findOne({ email: adminEmail.toLowerCase() });
    if (!existing) {
      const superAdminRole = await this.roleModel.findOne({ name: 'SUPER_ADMIN' });
      const passwordHash = await bcrypt.hash(adminPassword, 12);

      await this.userModel.create({
        email: adminEmail.toLowerCase(),
        passwordHash,
        firstName: 'System',
        lastName: 'Administrator',
        roleIds: superAdminRole ? [superAdminRole._id] : [],
        status: UserStatus.ACTIVE,
        userType: UserType.STAFF,
      });
      this.logger.warn(`Seeded development SUPER_ADMIN account: ${adminEmail}`);
    }

    const opsAdminEmail = 'admin.ops@mallandt.local';
    const existingOpsAdmin = await this.userModel.findOne({ email: opsAdminEmail });
    if (!existingOpsAdmin) {
      const adminRole = await this.roleModel.findOne({ name: 'ADMIN' });
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await this.userModel.create({
        email: opsAdminEmail,
        passwordHash,
        firstName: 'Operations',
        lastName: 'Admin',
        roleIds: adminRole ? [adminRole._id] : [],
        status: UserStatus.ACTIVE,
        userType: UserType.STAFF,
      });
      this.logger.warn(`Seeded development ADMIN account: ${opsAdminEmail}`);
    }
  }

  private async seedDemoTraineesAndRegistrations(): Promise<void> {
    const traineeRole = await this.roleModel.findOne({ name: 'TRAINEE' });
    const traineePasswordHash = await bcrypt.hash('Trainee@2026!', 12);

    const demoTrainees = [
      {
        email: 'trainee@mallandt.local',
        firstName: 'Aarav',
        lastName: 'Sharma',
        phone: '+91 98765 43210',
        highestQualification: 'B.Tech Mechanical Engineering',
        companyOrOrganization: 'Larsen & Toubro Heavy Engineering',
        ndtExperienceYears: 2,
        city: 'Bhubaneswar',
        state: 'Odisha',
        address: 'Plot 14, Industrial Estate, Bhubaneswar',
      },
      {
        email: 'priya.trainee@mallandt.local',
        firstName: 'Priya',
        lastName: 'Nair',
        phone: '+91 98201 11223',
        highestQualification: 'Diploma in Mechanical Engineering',
        companyOrOrganization: 'Reliance Infrastructure',
        ndtExperienceYears: 1,
        city: 'Gandhinagar',
        state: 'Gujarat',
        address: 'Sector 11, Gandhinagar',
      },
    ];

    const traineeMap = new Map<string, UserDocument>();
    for (const item of demoTrainees) {
      let user = await this.userModel.findOne({ email: item.email });
      if (!user) {
        user = await this.userModel.create({
          ...item,
          passwordHash: traineePasswordHash,
          roleIds: traineeRole ? [traineeRole._id] : [],
          status: UserStatus.ACTIVE,
          userType: UserType.TRAINEE,
        });
        this.logger.warn(`Seeded demo TRAINEE account: ${item.email}`);
      }
      traineeMap.set(item.email, user);
    }

    const courses = await this.courseModel.find({ isDeleted: false }).sort({ code: 1 }).lean();
    if (courses.length === 0) return;

    const utCourse = courses.find((c) => c.code === 'UT-L2') ?? courses[0];
    const mtCourse = courses.find((c) => c.code === 'MT-L2') ?? courses[1] ?? courses[0];
    const ptCourse = courses.find((c) => c.code === 'PT-L2') ?? courses[2] ?? courses[0];

    const [utBatch, mtBatch, ptBatch] = await Promise.all([
      this.batchModel.findOne({ courseId: utCourse._id }),
      this.batchModel.findOne({ courseId: mtCourse._id }),
      this.batchModel.findOne({ courseId: ptCourse._id }),
    ]);

    const adminUser = await this.userModel
      .findOne({ userType: UserType.STAFF, isDeleted: false })
      .select('_id')
      .lean();
    const aarav = traineeMap.get('trainee@mallandt.local');
    const priya = traineeMap.get('priya.trainee@mallandt.local');

    const now = new Date();
    const sampleRegistrations = [
      utBatch && aarav
        ? {
            registrationNumber: 'MNDT-TRN-2026-0001',
            courseId: utCourse._id,
            batchId: utBatch._id,
            userId: aarav._id,
            candidateName: `${aarav.firstName} ${aarav.lastName}`,
            email: aarav.email,
            phone: aarav.phone ?? '+91 98765 43210',
            companyOrOrganization: aarav.companyOrOrganization,
            highestQualification: aarav.highestQualification ?? 'B.Tech Mechanical Engineering',
            ndtExperienceYears: aarav.ndtExperienceYears ?? 2,
            city: aarav.city,
            state: aarav.state,
            address: aarav.address,
            status: TrainingRegistrationStatus.COMPLETED,
            disclaimerAccepted: true,
            reviewedBy: adminUser?._id,
            reviewNotes: 'All theory & practical ultrasonic evaluations completed satisfactorily.',
            confirmedAt: new Date(now.getTime() - 15 * 86400000),
            completedAt: new Date(now.getTime() - 2 * 86400000),
            certificateNumber: 'MNDT-CERT-2026-0001',
            certificateIssued: true,
            certificateIssuedAt: new Date(now.getTime() - 2 * 86400000),
            certificateIssuedBy: adminUser?._id,
            certificateRemarks:
              'Completed Ultrasonic Testing Level II classroom and practical lab.',
            trainingHours: 40,
            validTill: new Date(now.getTime() + 5 * 365 * 86400000),
            examinerName: 'Technical Head',
            examinerDetails: 'ASNT NDT Level III (UT, MT, PT, RT, VT)',
            generalMarksObtained: 36,
            generalTotalMarks: 40,
            specificMarksObtained: 18,
            specificTotalMarks: 20,
            practicalMarksObtained: 91,
            practicalTotalMarks: 100,
            nearVision: 'J1 at 12 inch',
            colorVision: 'Normal',
            shadesOfGray: 'Normal',
            eyeExamDate: new Date(now.getTime() - 3 * 86400000),
            statusHistory: [
              {
                status: TrainingRegistrationStatus.SUBMITTED,
                notes: 'Registration submitted by trainee',
                changedAt: new Date(now.getTime() - 20 * 86400000),
              },
              {
                status: TrainingRegistrationStatus.CONFIRMED,
                changedBy: adminUser?._id,
                notes: 'Batch seat confirmed',
                changedAt: new Date(now.getTime() - 15 * 86400000),
              },
              {
                status: TrainingRegistrationStatus.COMPLETED,
                changedBy: adminUser?._id,
                notes: 'Training completed & certificate MNDT-CERT-2026-0001 issued',
                changedAt: new Date(now.getTime() - 2 * 86400000),
              },
            ],
          }
        : null,
      mtBatch && aarav
        ? {
            registrationNumber: 'MNDT-TRN-2026-0002',
            courseId: mtCourse._id,
            batchId: mtBatch._id,
            userId: aarav._id,
            candidateName: `${aarav.firstName} ${aarav.lastName}`,
            email: aarav.email,
            phone: aarav.phone ?? '+91 98765 43210',
            companyOrOrganization: aarav.companyOrOrganization,
            highestQualification: aarav.highestQualification ?? 'B.Tech Mechanical Engineering',
            ndtExperienceYears: aarav.ndtExperienceYears ?? 2,
            city: aarav.city,
            state: aarav.state,
            address: aarav.address,
            status: TrainingRegistrationStatus.CONFIRMED,
            disclaimerAccepted: true,
            reviewedBy: adminUser?._id,
            reviewNotes: 'Confirmed for upcoming Magnetic Particle Testing batch.',
            confirmedAt: new Date(now.getTime() - 3 * 86400000),
            statusHistory: [
              {
                status: TrainingRegistrationStatus.SUBMITTED,
                notes: 'Registration submitted by trainee',
                changedAt: new Date(now.getTime() - 5 * 86400000),
              },
              {
                status: TrainingRegistrationStatus.CONFIRMED,
                changedBy: adminUser?._id,
                notes: 'Confirmed by administrator',
                changedAt: new Date(now.getTime() - 3 * 86400000),
              },
            ],
          }
        : null,
      ptBatch && priya
        ? {
            registrationNumber: 'MNDT-TRN-2026-0003',
            courseId: ptCourse._id,
            batchId: ptBatch._id,
            userId: priya._id,
            candidateName: `${priya.firstName} ${priya.lastName}`,
            email: priya.email,
            phone: priya.phone ?? '+91 98201 11223',
            companyOrOrganization: priya.companyOrOrganization,
            highestQualification: priya.highestQualification ?? 'Diploma in Mechanical Engineering',
            ndtExperienceYears: priya.ndtExperienceYears ?? 1,
            city: priya.city,
            state: priya.state,
            address: priya.address,
            status: TrainingRegistrationStatus.SUBMITTED,
            disclaimerAccepted: true,
            statusHistory: [
              {
                status: TrainingRegistrationStatus.SUBMITTED,
                notes: 'Registration submitted by trainee',
                changedAt: new Date(now.getTime() - 1 * 86400000),
              },
            ],
          }
        : null,
    ].filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

    for (const reg of sampleRegistrations) {
      const existingReg = await this.registrationModel.findOne({
        registrationNumber: reg.registrationNumber,
      });
      if (!existingReg) {
        await this.registrationModel.create(reg);
        if (
          reg.status === TrainingRegistrationStatus.CONFIRMED ||
          reg.status === TrainingRegistrationStatus.COMPLETED
        ) {
          await this.batchModel.updateOne(
            { _id: reg.batchId, $expr: { $lt: ['$enrolledCount', '$capacity'] } },
            { $inc: { enrolledCount: 1 } },
          );
        }
      } else if (
        existingReg.registrationNumber === 'MNDT-TRN-2026-0001' &&
        existingReg.generalMarksObtained === undefined
      ) {
        await this.registrationModel.updateOne(
          { _id: existingReg._id },
          {
            $set: {
              trainingHours: 40,
              validTill: new Date(now.getTime() + 5 * 365 * 86400000),
              examinerName: 'Technical Head',
              examinerDetails: 'ASNT NDT Level III (UT, MT, PT, RT, VT)',
              generalMarksObtained: 36,
              generalTotalMarks: 40,
              specificMarksObtained: 18,
              specificTotalMarks: 20,
              practicalMarksObtained: 91,
              practicalTotalMarks: 100,
              nearVision: 'J1 at 12 inch',
              colorVision: 'Normal',
              shadesOfGray: 'Normal',
              eyeExamDate: new Date(now.getTime() - 3 * 86400000),
            },
          },
        );
      }
    }
  }

  private async seedCompanyProfileAndLocations(): Promise<void> {
    const profilePayload = {
      companyName: 'Malla NDT Pvt. Ltd.',
      legalName: 'Malla NDT Private Limited',
      tagline: 'Precision in Inspection. Confidence in Integrity.',
      serviceTagline: 'NDT INSPECTION | TESTING | TRAINING | ENGINEERING SERVICES',
      establishedYear: 2026,
      aboutSummary:
        'Malla NDT Pvt. Ltd. is a trusted provider of Non-Destructive Testing (NDT), industrial inspection, mechanical and civil testing, ASNT Level III consultancy, qualified manpower supply, and training services across India. Our experienced professionals deliver reliable inspection solutions to the aerospace, power, oil and gas, marine, steel, fabrication, and infrastructure sectors in compliance with ASNT, AWS, ASTM, IS, and API standards.',
      vision:
        "To become one of India's most trusted NDT inspection and training organizations through quality, integrity, and technical excellence.",
      mission: [
        'Deliver accurate and reliable inspection services.',
        'Provide world-class NDT training.',
        'Ensure customer satisfaction.',
        'Promote safety and quality in every project.',
      ],
      whyChooseUs: [
        'Experienced ASNT Level III professionals',
        'Qualified and skilled inspection team',
        'Modern NDT equipment and techniques',
        'Quick and accurate report delivery',
        'Competitive pricing',
        'PAN India service support',
        'Strong industrial safety compliance',
        'Customer-focused approach',
      ],
      qualityPolicy: [
        'Accurate inspection',
        'Reliable reporting',
        'Safety',
        'Continuous improvement',
        'Customer satisfaction',
      ],
      safetyCommitment: [
        'Follow industrial safety standards',
        'Deploy qualified personnel',
        'Use calibrated equipment',
        'Ensure timely reporting',
        'Maintain ethical practices',
      ],
      standardsFollowed: ['ASNT', 'AWS', 'ASTM', 'IS', 'API Standards'],
      primaryEmail: 'info.mallandt@gmail.com',
      secondaryEmail: '',
      primaryPhone: '+91 97778 54338',
      secondaryPhone: '',
      logoUrl: '/assets/images/brand/malla-ndt-full-logo.png',
      markUrl: '/assets/images/brand/malla-ndt-mn-mark.png',
      isActive: true,
    };

    const existingProfile = await this.companyModel.findOne({ isActive: true });
    if (!existingProfile) {
      await this.companyModel.create(profilePayload);
    } else {
      await this.companyModel.updateOne(
        { _id: existingProfile._id },
        {
          $set: {
            serviceTagline: profilePayload.serviceTagline,
            establishedYear: profilePayload.establishedYear,
            aboutSummary: profilePayload.aboutSummary,
            standardsFollowed: profilePayload.standardsFollowed,
            primaryEmail: profilePayload.primaryEmail,
            secondaryEmail: '',
            primaryPhone: profilePayload.primaryPhone,
            secondaryPhone: '',
          },
        },
      );
    }

    const headOfficePayload = {
      name: 'Head Office — Odisha',
      type: LocationType.HEAD_OFFICE,
      addressLine1: 'Plot no-179 Samagola, Kujang',
      city: 'Kujang',
      district: 'Jagatsinghapur',
      state: 'Odisha',
      postalCode: '754141',
      country: 'India',
      phones: ['+91 97778 54338'],
      emails: ['info.mallandt@gmail.com'],
      isPrimary: true,
      isActive: true,
    };

    const existingHeadOffice = await this.locationModel.findOne({
      type: LocationType.HEAD_OFFICE,
    });
    if (!existingHeadOffice) {
      await this.locationModel.insertMany([
        headOfficePayload,
        {
          name: 'Branch Office — Gujarat',
          type: LocationType.BRANCH_OFFICE,
          addressLine1: 'Juno Kuvo, Old Block No. 2214',
          addressLine2: 'Shertha',
          city: 'Shertha',
          district: 'Gandhinagar',
          state: 'Gujarat',
          postalCode: '382423',
          country: 'India',
          phones: ['+91 97778 54338'],
          emails: ['info.mallandt@gmail.com'],
          isPrimary: false,
          isActive: true,
        },
      ]);
    } else {
      await this.locationModel.updateOne(
        { _id: existingHeadOffice._id },
        { $set: headOfficePayload },
      );
      await this.locationModel.updateMany(
        { type: LocationType.BRANCH_OFFICE },
        { $set: { phones: ['+91 97778 54338'], emails: ['info.mallandt@gmail.com'] } },
      );
    }
  }

  private async seedNdtServices(): Promise<void> {
    const categoryImageMap: Record<NdtCategory, string> = {
      [NdtCategory.CONVENTIONAL_NDT]: '/assets/images/services/conventional-ndt.jpg',
      [NdtCategory.ADVANCED_NDT]: '/assets/images/services/advanced-ndt.jpg',
      [NdtCategory.CIVIL_NDT]: '/assets/images/services/civil-ndt.jpg',
      [NdtCategory.CONDITION_MONITORING]: '/assets/images/gallery/field-inspection-service.jpg',
    };

    for (const item of SEED_NDT_SERVICES) {
      const heroImageUrl = categoryImageMap[item.category];
      const { standards, technicalExplanation, ...insertFields } = item;
      await this.ndtServiceModel.updateOne(
        { code: item.code },
        {
          $setOnInsert: { ...insertFields, heroImageUrl },
          $set: {
            standards,
            technicalExplanation,
          },
        },
        { upsert: true },
      );
      await this.ndtServiceModel.updateOne(
        { code: item.code, $or: [{ heroImageUrl: { $exists: false } }, { heroImageUrl: '' }] },
        { $set: { heroImageUrl } },
      );
    }
  }

  private async seedConsultancyAndTpiServices(): Promise<void> {
    const heroImageMap: Record<string, string> = {
      'level-iii-consultancy': '/assets/images/services/consultancy-tpi.jpg',
      'third-party-inspection': '/assets/images/services/consultancy-tpi.jpg',
      'man-power-supply': '/assets/images/gallery/field-inspection-service.jpg',
      'other-inspection-engineering-services': '/assets/images/services/advanced-ndt.jpg',
    };
    for (const item of SEED_SERVICES) {
      const heroImageUrl = heroImageMap[item.slug] ?? '/assets/images/services/consultancy-tpi.jpg';
      const { applicableStandards, ...insertFields } = item;
      await this.serviceModel.updateOne(
        { slug: item.slug },
        {
          $setOnInsert: { ...insertFields, heroImageUrl },
          $set: { applicableStandards },
        },
        { upsert: true },
      );
      await this.serviceModel.updateOne(
        { slug: item.slug, $or: [{ heroImageUrl: { $exists: false } }, { heroImageUrl: '' }] },
        { $set: { heroImageUrl } },
      );
    }
  }

  private async seedGallery(): Promise<void> {
    for (const item of SEED_GALLERY_ITEMS) {
      await this.galleryModel.updateOne(
        { slug: item.slug },
        { $setOnInsert: item },
        { upsert: true },
      );
      if (item.category === GalleryCategory.MACHINES) {
        await this.galleryModel.updateOne(
          { slug: item.slug },
          { $set: { isPublished: false, isFeatured: false } },
        );
      }
    }
    await this.galleryModel.updateMany(
      { location: /Orissa/i },
      { $set: { location: 'Kujang Training Center, Jagatsinghapur, Odisha' } },
    );
  }

  private async seedIndustries(): Promise<void> {
    for (const item of SEED_INDUSTRIES) {
      await this.industryModel.updateOne(
        { slug: item.slug },
        { $setOnInsert: item },
        { upsert: true },
      );
    }
  }

  private async seedTeamMembers(): Promise<void> {
    const count = await this.teamModel.countDocuments();
    if (count === 0) {
      await this.teamModel.insertMany(SEED_TEAM);
    } else {
      await this.teamModel.updateOne(
        { fullName: 'Mr. Suryakanta Malla' },
        {
          $set: {
            certifications: [
              'SNT-TC-1A Level II (UT, MT, PT, RT, ECT)',
              'AWS Inspection Practices',
            ],
          },
        },
      );
    }
  }

  private async seedTrainingCoursesAndBatches(): Promise<void> {
    for (const course of SEED_TRAINING_COURSES) {
      await this.courseModel.updateOne(
        { code: course.code },
        { $setOnInsert: course },
        { upsert: true },
      );
    }

    await this.batchModel.updateMany(
      { locationName: /Pipili|Orissa/i },
      { $set: { locationName: 'Kujang Training Center, Odisha' } },
    );

    const batchCount = await this.batchModel.countDocuments();
    if (batchCount === 0) {
      const courses = await this.courseModel.find().lean();
      const now = new Date();
      const batchesToCreate = courses.map((course, idx) => {
        const start = new Date(now.getTime() + (idx + 1) * 14 * 86400000);
        const end = new Date(start.getTime() + course.durationDays * 86400000);
        return {
          batchCode: `${course.code}-2026-B1`,
          courseId: course._id,
          locationName: 'Kujang Training Center, Odisha',
          startDate: start,
          endDate: end,
          mode: TrainingMode.HYBRID,
          capacity: 15,
          enrolledCount: 0,
          status: TrainingBatchStatus.OPEN,
          isPublished: true,
        };
      });
      if (batchesToCreate.length > 0) {
        await this.batchModel.insertMany(batchesToCreate);
      }
    }
  }

  private async seedClients(): Promise<void> {
    for (let i = 0; i < SEED_CLIENTS.length; i++) {
      const name = SEED_CLIENTS[i];
      const slug = toSlug(name);
      await this.clientModel.updateOne(
        { slug },
        {
          $setOnInsert: {
            name,
            slug,
            verificationStatus: ClientVerificationStatus.PENDING_CONFIRMATION,
            isFeatured: false,
            displayOrder: i + 1,
            isPublished: false, // Must be confirmed by management before public logo display
          },
        },
        { upsert: true },
      );
    }
  }

  private async seedProjectCategories(): Promise<void> {
    const categories = [
      {
        slug: 'ndt-inspection',
        name: 'NDT Inspection',
        description: 'Conventional & Advanced NDT projects',
      },
      {
        slug: 'civil-structural-health',
        name: 'Civil & Structural Health',
        description: 'Concrete & reinforcement diagnostics',
      },
      {
        slug: 'third-party-inspection',
        name: 'Third Party Inspection',
        description: 'Fabrication & manufacturing TPI',
      },
      {
        slug: 'condition-monitoring',
        name: 'Condition Monitoring',
        description: 'Asset monitoring & predictive diagnostics',
      },
    ];
    for (const cat of categories) {
      await this.projectCategoryModel.updateOne(
        { slug: cat.slug },
        { $setOnInsert: cat },
        { upsert: true },
      );
    }
  }

  private async seedPagesAndSeo(): Promise<void> {
    const pages = [
      {
        slug: 'home',
        title: 'Malla NDT Pvt. Ltd. — Precision in Inspection. Confidence in Integrity.',
        subtitle: 'NDT INSPECTION | TESTING | TRAINING | ENGINEERING SERVICES',
        status: PageStatus.PUBLISHED,
        sections: [
          {
            key: 'hero',
            heading: 'Precision in Inspection. Confidence in Integrity.',
            body: 'Trusted Non-Destructive Testing, Industrial Inspection, Civil NDT, Consultancy, and Training Services across India.',
            items: [
              'ASNT Level III Leadership',
              'PAN India Service Support',
              'Calibrated Equipment & Rapid Reporting',
            ],
            order: 1,
          },
        ],
      },
      {
        slug: 'about',
        title: 'About Malla NDT Pvt. Ltd.',
        subtitle: 'Established in 2026 — Delivering Technical Excellence Across India',
        status: PageStatus.PUBLISHED,
        sections: [
          {
            key: 'overview',
            heading: 'Company Overview',
            body: 'Malla NDT Pvt. Ltd. delivers Non-Destructive Testing, Third Party Inspection, Level III Consultancy, Civil NDT, and NDT Training solutions to aerospace, power, oil and gas, steel, marine, and infrastructure clients.',
            items: [],
            order: 1,
          },
        ],
      },
    ];

    for (const page of pages) {
      await this.pageModel.updateOne({ slug: page.slug }, { $setOnInsert: page }, { upsert: true });
      if (page.slug === 'about' || page.slug === 'home') {
        await this.pageModel.updateOne({ slug: page.slug }, { $set: { subtitle: page.subtitle } });
      }
    }

    const seoEntries = [
      {
        routePath: '/',
        title: 'Malla NDT Pvt. Ltd. | Precision in Inspection. Confidence in Integrity.',
        description:
          'Malla NDT Pvt. Ltd. provides Conventional & Advanced NDT, Civil NDT, Third Party Inspection, Level III Consultancy, and NDT Training across India.',
        keywords: [
          'Malla NDT',
          'NDT Services India',
          'Ultrasonic Testing',
          'PAUT',
          'TOFD',
          'Civil NDT',
          'NDT Training',
        ],
        noIndex: false,
      },
      {
        routePath: '/admin',
        title: 'Admin Console | Malla NDT Pvt. Ltd.',
        description: 'Internal administration portal for Malla NDT Pvt. Ltd.',
        keywords: [],
        noIndex: true,
      },
    ];

    for (const seo of seoEntries) {
      await this.seoModel.updateOne(
        { routePath: seo.routePath },
        { $setOnInsert: seo },
        { upsert: true },
      );
    }
  }
}
