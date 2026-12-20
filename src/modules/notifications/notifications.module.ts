import { Controller, Get, Injectable, Module, Param, Patch } from '@nestjs/common';
import { InjectModel, MongooseModule } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model, Types } from 'mongoose';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import {
  Notification,
  NotificationDocument,
  NotificationSchema,
  User,
  UserDocument,
  UserSchema,
  UserStatus,
} from '../../database/schemas';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name) private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async notifyStaff(payload: {
    type: string;
    title: string;
    message: string;
    link?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const activeStaff = await this.userModel
      .find({ status: UserStatus.ACTIVE, isDeleted: false })
      .select('_id')
      .limit(25)
      .lean();

    if (activeStaff.length === 0) return;

    await this.notificationModel.insertMany(
      activeStaff.map((staff) => ({
        recipientUserId: staff._id,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        link: payload.link,
        metadata: payload.metadata ?? {},
      })),
    );
  }

  findForUser(userId: string) {
    return this.notificationModel
      .find({ recipientUserId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
  }

  markRead(id: string, userId: string) {
    return this.notificationModel
      .findOneAndUpdate(
        { _id: id, recipientUserId: new Types.ObjectId(userId) },
        { $set: { isRead: true, readAt: new Date() } },
        { new: true },
      )
      .lean();
  }
}

@ApiTags('Admin Notifications')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/notifications', version: '1' })
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List notifications for current admin user' })
  async findMine(@CurrentUser('userId') userId: string) {
    const data = await this.notificationsService.findForUser(userId);
    return buildSuccessResponse(data, 'Notifications fetched successfully');
  }

  @Patch(':id/read')
  async markRead(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    const data = await this.notificationsService.markRead(id, userId);
    return buildSuccessResponse(data, 'Notification marked as read');
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
