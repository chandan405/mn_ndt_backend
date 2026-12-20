import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { InjectModel, MongooseModule } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import {
  Enquiry,
  EnquiryDocument,
  EnquirySchema,
  TrainingRegistration,
  TrainingRegistrationDocument,
  TrainingRegistrationSchema,
} from '../../database/schemas';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Enquiry.name) private readonly enquiryModel: Model<EnquiryDocument>,
    @InjectModel(TrainingRegistration.name)
    private readonly registrationModel: Model<TrainingRegistrationDocument>,
  ) {}

  async getOperationalReports() {
    const [enquiryByStatus, enquiryByIndustry, registrationByStatus, registrationByCourse] =
      await Promise.all([
        this.enquiryModel.aggregate([
          { $match: { isDeleted: false } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        this.enquiryModel.aggregate([
          { $match: { isDeleted: false, industry: { $exists: true, $ne: '' } } },
          { $group: { _id: '$industry', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ]),
        this.registrationModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        this.registrationModel.aggregate([
          {
            $lookup: {
              from: 'training_courses',
              localField: 'courseId',
              foreignField: '_id',
              as: 'course',
            },
          },
          { $unwind: { path: '$course', preserveNullAndEmptyArrays: true } },
          { $group: { _id: '$course.title', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
      ]);

    return {
      enquiryByStatus,
      enquiryByIndustry,
      registrationByStatus,
      registrationByCourse,
    };
  }
}

@ApiTags('Admin Reports')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/reports', version: '1' })
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @RequirePermissions('reports.read')
  @ApiOperation({ summary: 'Get enquiry CRM and training registration analytics reports' })
  async getReports() {
    const data = await this.reportsService.getOperationalReports();
    return buildSuccessResponse(data, 'Reports fetched successfully');
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Enquiry.name, schema: EnquirySchema },
      { name: TrainingRegistration.name, schema: TrainingRegistrationSchema },
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
