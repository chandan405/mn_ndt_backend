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
    if (existing) {
      return;
    }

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

  private async seedCompanyProfileAndLocations(): Promise<void> {
    const existingProfile = await this.companyModel.findOne({ isActive: true });
    if (!existingProfile) {
      await this.companyModel.create({
        companyName: 'Malla NDT Pvt. Ltd.',
        legalName: 'Malla NDT Private Limited',
        tagline: 'Precision in Inspection. Confidence in Integrity.',
        serviceTagline: 'NDT | INSPECTION | TESTING | TRAINING | ENGINEERING SERVICES',
        establishedYear: 2021,
        aboutSummary:
          'Malla NDT Pvt. Ltd. is a trusted provider of Non-Destructive Testing (NDT), industrial inspection, mechanical and civil testing, consultancy, and training services across India. Our experienced professionals deliver reliable inspection solutions to the aerospace, power, oil and gas, marine, steel, fabrication, and infrastructure sectors in compliance with national and international standards.',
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
        standardsFollowed: ['ASNT', 'ISO 9712', 'ASTM', 'IS', 'API Standards'],
        primaryEmail: 'abinash.ndtservices@gmail.com',
        secondaryEmail: 'surya.aes.ndtservices@gmail.com',
        primaryPhone: '+91 82493 52281',
        secondaryPhone: '+91 63705 41423',
        logoUrl: '/assets/images/brand/malla-ndt-full-logo.png',
        markUrl: '/assets/images/brand/malla-ndt-mn-mark.png',
        verificationNotes: [
          'Confirm official Vision wording (India-focused vs Global partner wording in Slide 3).',
          'Confirm whether corporate domain emails replace Gmail contacts prior to launch.',
        ],
        isActive: true,
      });
    }

    const locationCount = await this.locationModel.countDocuments();
    if (locationCount === 0) {
      await this.locationModel.insertMany([
        {
          name: 'Head Office — Odisha',
          type: LocationType.HEAD_OFFICE,
          addressLine1: 'Gudia Pokhari, Pipili',
          city: 'Pipili',
          district: 'Puri',
          state: 'Odisha',
          postalCode: '752104',
          country: 'India',
          phones: ['+91 82493 52281', '+91 63705 41423'],
          emails: ['abinash.ndtservices@gmail.com', 'surya.aes.ndtservices@gmail.com'],
          isPrimary: true,
          isActive: true,
        },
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
          phones: ['+91 82493 52281', '+91 63705 41423'],
          emails: ['abinash.ndtservices@gmail.com', 'surya.aes.ndtservices@gmail.com'],
          isPrimary: false,
          isActive: true,
        },
      ]);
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
      await this.ndtServiceModel.updateOne(
        { code: item.code },
        { $setOnInsert: { ...item, heroImageUrl } },
        { upsert: true },
      );
      await this.ndtServiceModel.updateOne(
        { code: item.code, $or: [{ heroImageUrl: { $exists: false } }, { heroImageUrl: '' }] },
        { $set: { heroImageUrl } },
      );
    }
  }

  private async seedConsultancyAndTpiServices(): Promise<void> {
    const heroImageUrl = '/assets/images/services/consultancy-tpi.jpg';
    for (const item of SEED_SERVICES) {
      await this.serviceModel.updateOne(
        { slug: item.slug },
        { $setOnInsert: { ...item, heroImageUrl } },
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
    }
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
          locationName: 'Pipili Training Center, Odisha',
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
        subtitle: 'NDT | INSPECTION | TESTING | TRAINING | ENGINEERING SERVICES',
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
        subtitle: 'Established in 2021 — Delivering Technical Excellence Across India',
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
