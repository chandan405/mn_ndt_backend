import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { InjectModel, MongooseModule } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model } from 'mongoose';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import {
  AuditLog,
  AuditLogDocument,
  AuditLogSchema,
  Enquiry,
  EnquiryDocument,
  EnquirySchema,
  EnquiryStatus,
  Project,
  ProjectDocument,
  ProjectSchema,
  TrainingCourse,
  TrainingCourseDocument,
  TrainingCourseSchema,
  TrainingRegistration,
  TrainingRegistrationDocument,
  TrainingRegistrationSchema,
} from '../../database/schemas';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Enquiry.name) private readonly enquiryModel: Model<EnquiryDocument>,
    @InjectModel(TrainingRegistration.name)
    private readonly registrationModel: Model<TrainingRegistrationDocument>,
    @InjectModel(TrainingCourse.name)
    private readonly courseModel: Model<TrainingCourseDocument>,
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(AuditLog.name) private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  private hasPermission(user: AuthenticatedUser | undefined, perm: string): boolean {
    if (!user) return false;
    if (user.roles.includes('SUPER_ADMIN') || user.permissions.includes('*')) return true;
    return user.permissions.includes(perm);
  }

  async getSummary(user?: AuthenticatedUser) {
    const canEnquiries = this.hasPermission(user, 'enquiries.read');
    const canTrainingRead = this.hasPermission(user, 'training.read');
    const canTrainingCourses = canTrainingRead || this.hasPermission(user, 'training.manage');
    const canProjects = this.hasPermission(user, 'projects.manage');
    const canAuditLogs = this.hasPermission(user, 'audit_logs.read');

    const [
      totalEnquiries,
      newEnquiries,
      pendingEnquiries,
      quotedEnquiries,
      trainingRegistrations,
      activeCourses,
      projectsCount,
      recentEnquiries,
      followUpReminders,
      recentActivities,
      monthlyEnquiries,
      serviceBreakdown,
    ] = await Promise.all([
      canEnquiries ? this.enquiryModel.countDocuments({ isDeleted: false }) : Promise.resolve(0),
      canEnquiries
        ? this.enquiryModel.countDocuments({ isDeleted: false, status: EnquiryStatus.NEW })
        : Promise.resolve(0),
      canEnquiries
        ? this.enquiryModel.countDocuments({
            isDeleted: false,
            status: {
              $in: [
                EnquiryStatus.NEW,
                EnquiryStatus.ASSIGNED,
                EnquiryStatus.IN_PROGRESS,
                EnquiryStatus.AWAITING_CUSTOMER,
              ],
            },
          })
        : Promise.resolve(0),
      canEnquiries
        ? this.enquiryModel.countDocuments({ isDeleted: false, status: EnquiryStatus.QUOTED })
        : Promise.resolve(0),
      canTrainingRead ? this.registrationModel.countDocuments() : Promise.resolve(0),
      canTrainingCourses
        ? this.courseModel.countDocuments({ isPublished: true, isDeleted: false })
        : Promise.resolve(0),
      canProjects ? this.projectModel.countDocuments({ isDeleted: false }) : Promise.resolve(0),
      canEnquiries
        ? this.enquiryModel
            .find({ isDeleted: false })
            .sort({ createdAt: -1 })
            .limit(8)
            .select(
              'enquiryNumber customerName companyName requestedServices status priority createdAt',
            )
            .lean()
        : Promise.resolve([]),
      canEnquiries
        ? this.enquiryModel
            .find({
              isDeleted: false,
              followUpDate: { $exists: true, $ne: null },
              status: { $nin: [EnquiryStatus.WON, EnquiryStatus.LOST, EnquiryStatus.CLOSED] },
            })
            .sort({ followUpDate: 1 })
            .limit(6)
            .select('enquiryNumber customerName companyName followUpDate status')
            .lean()
        : Promise.resolve([]),
      canAuditLogs
        ? this.auditLogModel.find().sort({ createdAt: -1 }).limit(10).lean()
        : Promise.resolve([]),
      canEnquiries
        ? this.enquiryModel.aggregate([
            { $match: { isDeleted: false } },
            {
              $group: {
                _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                count: { $sum: 1 },
              },
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            { $limit: 12 },
          ])
        : Promise.resolve([]),
      canEnquiries
        ? this.enquiryModel.aggregate([
            { $match: { isDeleted: false } },
            { $unwind: '$requestedServices' },
            { $group: { _id: '$requestedServices', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ])
        : Promise.resolve([]),
    ]);

    return {
      cards: {
        totalEnquiries,
        newEnquiries,
        pendingEnquiries,
        quotedEnquiries,
        trainingRegistrations,
        activeCourses,
        projectsCount,
      },
      recentEnquiries,
      followUpReminders,
      recentActivities,
      charts: {
        monthlyEnquiries,
        serviceBreakdown,
      },
    };
  }
}

@ApiTags('Admin Dashboard')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/dashboard', version: '1' })
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @RequirePermissions('dashboard.read')
  @ApiOperation({ summary: 'Get real-time MongoDB-backed admin dashboard metrics and trends' })
  async getSummary(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.dashboardService.getSummary(user);
    return buildSuccessResponse(data, 'Dashboard summary fetched successfully');
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Enquiry.name, schema: EnquirySchema },
      { name: TrainingRegistration.name, schema: TrainingRegistrationSchema },
      { name: TrainingCourse.name, schema: TrainingCourseSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
